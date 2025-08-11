-- Restore Missing Tables After Backup
-- Run this in Supabase SQL Editor after checking what's missing

-- =============================================================================
-- STEP 1: CREATE CORE TABLES IF THEY DON'T EXIST
-- =============================================================================

-- Create customers table
CREATE TABLE IF NOT EXISTS public.customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  name TEXT,
  strategy_settings JSONB DEFAULT '{"language": "he", "content_style": "professional"}'::jsonb,
  brand_settings JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create owner_config table
CREATE TABLE IF NOT EXISTS public.owner_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id UUID NOT NULL REFERENCES auth.users(id),
  global_settings JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create youtube_channels table
CREATE TABLE IF NOT EXISTS public.youtube_channels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  channel_id TEXT NOT NULL,
  channel_name TEXT NOT NULL,
  channel_url TEXT NOT NULL,
  active_status BOOLEAN DEFAULT true,
  scan_frequency_minutes INTEGER DEFAULT 360,
  last_scan_at TIMESTAMP WITH TIME ZONE,
  next_scan_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, channel_id)
);

-- Create videos table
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

-- Create article_previews table
CREATE TABLE IF NOT EXISTS public.article_previews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  video_id TEXT NOT NULL,
  channel_id TEXT,
  channel_name TEXT,
  video_title TEXT,
  video_url TEXT,
  suggested_title TEXT,
  suggested_content TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  ai_analysis_metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create articles table
CREATE TABLE IF NOT EXISTS public.articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  video_id TEXT,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'processing', 'ready', 'published')),
  published_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create youtube_api_keys table
CREATE TABLE IF NOT EXISTS public.youtube_api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
  api_key TEXT NOT NULL,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'disabled', 'failed', 'rate_limited')),
  daily_quota_limit INTEGER DEFAULT 10000,
  daily_quota_used INTEGER DEFAULT 0,
  error_count INTEGER DEFAULT 0,
  last_used_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create openai_api_keys table
CREATE TABLE IF NOT EXISTS public.openai_api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
  api_key TEXT NOT NULL,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'disabled', 'failed', 'rate_limited')),
  daily_quota_limit INTEGER DEFAULT 10000,
  daily_quota_used INTEGER DEFAULT 0,
  error_count INTEGER DEFAULT 0,
  last_used_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create system_controls table
CREATE TABLE IF NOT EXISTS public.system_controls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key TEXT UNIQUE NOT NULL,
  setting_value TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================================================
-- STEP 2: INSERT DEFAULT DATA
-- =============================================================================

-- Insert default system controls
INSERT INTO public.system_controls (setting_key, setting_value, description) VALUES
('youtube_monitoring_enabled', 'true', 'Enable YouTube channel monitoring'),
('article_generation_enabled', 'true', 'Enable article generation'),
('default_scan_frequency_minutes', '360', 'Default scan frequency in minutes')
ON CONFLICT (setting_key) DO NOTHING;

-- =============================================================================
-- STEP 3: ENABLE ROW LEVEL SECURITY
-- =============================================================================

ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.owner_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.youtube_channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.article_previews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.youtube_api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.openai_api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_controls ENABLE ROW LEVEL SECURITY;

-- =============================================================================
-- STEP 4: CREATE BASIC POLICIES
-- =============================================================================

-- Customers policies
CREATE POLICY "Users can view own customer data" ON public.customers
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own customer data" ON public.customers
  FOR UPDATE USING (auth.uid() = user_id);

-- YouTube channels policies
CREATE POLICY "Users can view own channels" ON public.youtube_channels
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own channels" ON public.youtube_channels
  FOR ALL USING (auth.uid() = user_id);

-- Article previews policies
CREATE POLICY "Users can view own article previews" ON public.article_previews
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own article previews" ON public.article_previews
  FOR ALL USING (auth.uid() = user_id);

-- Articles policies
CREATE POLICY "Users can view own articles" ON public.articles
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own articles" ON public.articles
  FOR ALL USING (auth.uid() = user_id);

-- API keys policies
CREATE POLICY "Users can view own API keys" ON public.youtube_api_keys
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own API keys" ON public.youtube_api_keys
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can view own OpenAI API keys" ON public.openai_api_keys
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own OpenAI API keys" ON public.openai_api_keys
  FOR ALL USING (auth.uid() = user_id);

-- System controls policies (owner only)
CREATE POLICY "Owner can manage system controls" ON public.system_controls
  FOR ALL USING (EXISTS (
    SELECT 1 FROM public.owner_config WHERE owner_user_id = auth.uid()
  ));

-- =============================================================================
-- STEP 5: CREATE INDEXES FOR PERFORMANCE
-- =============================================================================

CREATE INDEX IF NOT EXISTS idx_youtube_channels_user_id ON public.youtube_channels(user_id);
CREATE INDEX IF NOT EXISTS idx_youtube_channels_active ON public.youtube_channels(active_status) WHERE active_status = true;
CREATE INDEX IF NOT EXISTS idx_article_previews_user_id ON public.article_previews(user_id);
CREATE INDEX IF NOT EXISTS idx_article_previews_status ON public.article_previews(status);
CREATE INDEX IF NOT EXISTS idx_articles_user_id ON public.articles(user_id);
CREATE INDEX IF NOT EXISTS idx_articles_status ON public.articles(status);
CREATE INDEX IF NOT EXISTS idx_videos_video_id ON public.videos(video_id);
CREATE INDEX IF NOT EXISTS idx_customers_user_id ON public.customers(user_id);

-- =============================================================================
-- STEP 6: VERIFY RESTORATION
-- =============================================================================

SELECT 'Tables created successfully' as status;
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('customers', 'owner_config', 'youtube_channels', 'videos', 'article_previews', 'articles', 'youtube_api_keys', 'openai_api_keys', 'system_controls')
ORDER BY table_name;
