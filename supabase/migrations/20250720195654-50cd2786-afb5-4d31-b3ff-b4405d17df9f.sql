-- COMPREHENSIVE DATABASE RESTRUCTURING
-- Fix all conflicts and duplications identified in the schema analysis

-- Step 1: Add missing fields to profiles table
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS subscription_tier TEXT DEFAULT 'free';

-- Step 2: Create dedicated videos table (single source of truth)
CREATE TABLE IF NOT EXISTS public.videos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id TEXT NOT NULL UNIQUE,
  channel_id TEXT NOT NULL,
  channel_name TEXT NOT NULL,
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  duration TEXT,
  description TEXT,
  transcript TEXT,
  thumbnail_url TEXT,
  view_count INTEGER DEFAULT 0,
  published_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 3: Create proper youtube_api_keys table structure
CREATE TABLE IF NOT EXISTS public.youtube_api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  api_key TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  daily_quota_used INTEGER DEFAULT 0,
  daily_quota_limit INTEGER DEFAULT 10000,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 4: Create service_usage table to replace ai_service_usage
CREATE TABLE IF NOT EXISTS public.service_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  service_type TEXT NOT NULL, -- 'openai', 'dalle', 'youtube'
  content_type TEXT NOT NULL, -- 'article', 'banner', 'preview'
  tokens_used INTEGER DEFAULT 0,
  cost_usd DECIMAL(10,4) DEFAULT 0,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 5: Create user_wp_credentials table
CREATE TABLE IF NOT EXISTS public.user_wp_credentials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  wp_url TEXT NOT NULL,
  wp_username TEXT NOT NULL,
  wp_password TEXT NOT NULL, -- Will be encrypted
  status TEXT DEFAULT 'connected',
  last_tested TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, wp_url)
);

-- Step 6: Add missing featured_image_url to articles
ALTER TABLE public.articles 
ADD COLUMN IF NOT EXISTS featured_image_url TEXT;

-- Step 7: Update foreign key relationships - standardize on customer_id
-- Remove user_id from article_previews (use customer_id only)
-- This requires data migration first

-- Migrate existing data: Ensure all article_previews have customer_id
UPDATE public.article_previews 
SET customer_id = (
  SELECT c.id 
  FROM public.customers c 
  WHERE c.user_id = article_previews.user_id
)
WHERE customer_id IS NULL AND user_id IS NOT NULL;

-- Step 8: Update youtube_channels to use user_id instead of customer_id
ALTER TABLE public.youtube_channels 
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

-- Migrate youtube_channels data
UPDATE public.youtube_channels 
SET user_id = (
  SELECT c.user_id 
  FROM public.customers c 
  WHERE c.id = youtube_channels.customer_id
)
WHERE user_id IS NULL;

-- Step 9: Add video_id reference to articles and link to videos table
ALTER TABLE public.articles 
ADD COLUMN IF NOT EXISTS video_id TEXT;

-- Step 10: Migrate video data from article_previews to videos table
INSERT INTO public.videos (video_id, channel_name, title, url, duration, created_at)
SELECT DISTINCT 
  ap.video_id,
  COALESCE(ap.channel_name, 'Unknown Channel'),
  COALESCE(ap.suggested_title, 'Unknown Title'),
  CONCAT('https://youtube.com/watch?v=', ap.video_id),
  ap.video_duration,
  ap.created_at
FROM public.article_previews ap
WHERE ap.video_id IS NOT NULL
ON CONFLICT (video_id) DO NOTHING;

-- Step 11: Update articles to reference video_id
UPDATE public.articles 
SET video_id = (
  SELECT ap.video_id 
  FROM public.article_previews ap 
  WHERE ap.generation_article_id = articles.id
)
WHERE video_id IS NULL;

-- Step 12: Sync featured_image_url from article_banners
UPDATE public.articles 
SET featured_image_url = (
  SELECT ab.banner_url 
  FROM public.article_banners ab 
  WHERE ab.article_id = articles.id 
  AND ab.generation_status = 'completed'
  AND ab.is_featured = true
  LIMIT 1
)
WHERE featured_image_url IS NULL;

-- Step 13: Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_videos_video_id ON public.videos(video_id);
CREATE INDEX IF NOT EXISTS idx_videos_channel_id ON public.videos(channel_id);
CREATE INDEX IF NOT EXISTS idx_youtube_api_keys_user_id ON public.youtube_api_keys(user_id);
CREATE INDEX IF NOT EXISTS idx_service_usage_user_id ON public.service_usage(user_id);
CREATE INDEX IF NOT EXISTS idx_user_wp_credentials_user_id ON public.user_wp_credentials(user_id);

-- Step 14: Add updated_at triggers for new tables
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_videos_updated_at
    BEFORE UPDATE ON public.videos
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_youtube_api_keys_updated_at
    BEFORE UPDATE ON public.youtube_api_keys
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_service_usage_updated_at
    BEFORE UPDATE ON public.service_usage
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_wp_credentials_updated_at
    BEFORE UPDATE ON public.user_wp_credentials
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Step 15: Enable RLS on new tables
ALTER TABLE public.videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.youtube_api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_wp_credentials ENABLE ROW LEVEL SECURITY;

-- Step 16: Create RLS policies for new tables
-- Videos - public read, admin write
CREATE POLICY "Anyone can view videos" ON public.videos
  FOR SELECT USING (true);

CREATE POLICY "Admin can manage videos" ON public.videos
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.owner_config WHERE owner_user_id = auth.uid())
  );

-- YouTube API Keys - users manage their own
CREATE POLICY "Users can manage their own YouTube API keys" ON public.youtube_api_keys
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Service Usage - users view their own, system can insert
CREATE POLICY "Users can view their own service usage" ON public.service_usage
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "System can insert service usage" ON public.service_usage
  FOR INSERT WITH CHECK (true);

-- WordPress Credentials - users manage their own
CREATE POLICY "Users can manage their own WP credentials" ON public.user_wp_credentials
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);