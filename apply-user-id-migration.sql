-- Apply User ID Standardization Migration
-- Run this in Supabase Dashboard SQL Editor
-- This will remove customer_id from article_previews and other tables

-- Step 1: Add user_name to article_previews (if not already added)
ALTER TABLE public.article_previews 
ADD COLUMN IF NOT EXISTS user_name TEXT;

-- Step 2: Populate user_name from customers table based on user_id
UPDATE public.article_previews 
SET user_name = (
  SELECT c.full_name 
  FROM public.customers c 
  WHERE c.user_id = article_previews.user_id
  LIMIT 1
)
WHERE user_name IS NULL AND user_id IS NOT NULL;

-- Step 3: Update RLS policies for article_previews to use user_id only
DROP POLICY IF EXISTS "Users can view own article previews" ON public.article_previews;
CREATE POLICY "Users can view own article previews" ON public.article_previews 
FOR SELECT USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can insert own article previews" ON public.article_previews;
CREATE POLICY "Users can insert own article previews" ON public.article_previews 
FOR INSERT WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can update own article previews" ON public.article_previews;
CREATE POLICY "Users can update own article previews" ON public.article_previews 
FOR UPDATE USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can delete own article previews" ON public.article_previews;
CREATE POLICY "Users can delete own article previews" ON public.article_previews 
FOR DELETE USING (user_id = auth.uid());

-- Step 4: Remove customer_id column from article_previews
ALTER TABLE public.article_previews 
DROP COLUMN IF EXISTS customer_id;

-- Step 5: Update indexes for article_previews
DROP INDEX IF EXISTS idx_article_previews_customer_id;
CREATE INDEX IF NOT EXISTS idx_article_previews_user_id ON public.article_previews(user_id);
CREATE INDEX IF NOT EXISTS idx_article_previews_user_name ON public.article_previews(user_name);

-- Step 6: Add user_id to other tables that need it
ALTER TABLE public.articles ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);
ALTER TABLE public.youtube_channels ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);
ALTER TABLE public.article_banners ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);
ALTER TABLE public.platform_connections ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);
ALTER TABLE public.publishing_queue ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);
ALTER TABLE public.ai_service_usage ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);
ALTER TABLE public.youtube_api_keys ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);
ALTER TABLE public.daily_banner_previews ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);

-- Step 7: Populate user_id in other tables
UPDATE public.articles SET user_id = (SELECT c.user_id FROM public.customers c WHERE c.id = articles.customer_id LIMIT 1) WHERE user_id IS NULL AND customer_id IS NOT NULL;
UPDATE public.youtube_channels SET user_id = (SELECT c.user_id FROM public.customers c WHERE c.id = youtube_channels.customer_id LIMIT 1) WHERE user_id IS NULL AND customer_id IS NOT NULL;
UPDATE public.article_banners SET user_id = (SELECT c.user_id FROM public.customers c WHERE c.id = article_banners.customer_id LIMIT 1) WHERE user_id IS NULL AND customer_id IS NOT NULL;
UPDATE public.notifications SET user_id = (SELECT c.user_id FROM public.customers c WHERE c.id = notifications.customer_id LIMIT 1) WHERE user_id IS NULL AND customer_id IS NOT NULL;
UPDATE public.platform_connections SET user_id = (SELECT c.user_id FROM public.customers c WHERE c.id = platform_connections.customer_id LIMIT 1) WHERE user_id IS NULL AND customer_id IS NOT NULL;
UPDATE public.publishing_queue SET user_id = (SELECT c.user_id FROM public.customers c WHERE c.id = publishing_queue.customer_id LIMIT 1) WHERE user_id IS NULL AND customer_id IS NOT NULL;
UPDATE public.reviews SET user_id = (SELECT c.user_id FROM public.customers c WHERE c.id = reviews.customer_id LIMIT 1) WHERE user_id IS NULL AND customer_id IS NOT NULL;
UPDATE public.ai_service_usage SET user_id = (SELECT c.user_id FROM public.customers c WHERE c.id = ai_service_usage.customer_id LIMIT 1) WHERE user_id IS NULL AND customer_id IS NOT NULL;
UPDATE public.youtube_api_keys SET user_id = (SELECT c.user_id FROM public.customers c WHERE c.id = youtube_api_keys.customer_id LIMIT 1) WHERE user_id IS NULL AND customer_id IS NOT NULL;
UPDATE public.daily_banner_previews SET user_id = (SELECT c.user_id FROM public.customers c WHERE c.id = daily_banner_previews.customer_id LIMIT 1) WHERE user_id IS NULL AND customer_id IS NOT NULL;

-- Step 8: Update RLS policies for all tables to use user_id
-- Articles
DROP POLICY IF EXISTS "Users can view own articles" ON public.articles;
CREATE POLICY "Users can view own articles" ON public.articles FOR SELECT USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can insert own articles" ON public.articles;
CREATE POLICY "Users can insert own articles" ON public.articles FOR INSERT WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can update own articles" ON public.articles;
CREATE POLICY "Users can update own articles" ON public.articles FOR UPDATE USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can delete own articles" ON public.articles;
CREATE POLICY "Users can delete own articles" ON public.articles FOR DELETE USING (user_id = auth.uid());

-- YouTube Channels
DROP POLICY IF EXISTS "Users can view own youtube channels" ON public.youtube_channels;
CREATE POLICY "Users can view own youtube channels" ON public.youtube_channels FOR SELECT USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can insert own youtube channels" ON public.youtube_channels;
CREATE POLICY "Users can insert own youtube channels" ON public.youtube_channels FOR INSERT WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can update own youtube channels" ON public.youtube_channels;
CREATE POLICY "Users can update own youtube channels" ON public.youtube_channels FOR UPDATE USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can delete own youtube channels" ON public.youtube_channels;
CREATE POLICY "Users can delete own youtube channels" ON public.youtube_channels FOR DELETE USING (user_id = auth.uid());

-- Step 9: Create indexes for user_id
CREATE INDEX IF NOT EXISTS idx_articles_user_id ON public.articles(user_id);
CREATE INDEX IF NOT EXISTS idx_youtube_channels_user_id ON public.youtube_channels(user_id);
CREATE INDEX IF NOT EXISTS idx_article_banners_user_id ON public.article_banners(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_platform_connections_user_id ON public.platform_connections(user_id);
CREATE INDEX IF NOT EXISTS idx_publishing_queue_user_id ON public.publishing_queue(user_id);
CREATE INDEX IF NOT EXISTS idx_reviews_user_id ON public.reviews(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_service_usage_user_id ON public.ai_service_usage(user_id);
CREATE INDEX IF NOT EXISTS idx_youtube_api_keys_user_id ON public.youtube_api_keys(user_id);
CREATE INDEX IF NOT EXISTS idx_daily_banner_previews_user_id ON public.daily_banner_previews(user_id);

-- Step 10: Remove customer_id columns from all tables
ALTER TABLE public.articles DROP COLUMN IF EXISTS customer_id;
ALTER TABLE public.youtube_channels DROP COLUMN IF EXISTS customer_id;
ALTER TABLE public.article_banners DROP COLUMN IF EXISTS customer_id;
ALTER TABLE public.notifications DROP COLUMN IF EXISTS customer_id;
ALTER TABLE public.platform_connections DROP COLUMN IF EXISTS customer_id;
ALTER TABLE public.publishing_queue DROP COLUMN IF EXISTS customer_id;
ALTER TABLE public.reviews DROP COLUMN IF EXISTS customer_id;
ALTER TABLE public.ai_service_usage DROP COLUMN IF EXISTS customer_id;
ALTER TABLE public.youtube_api_keys DROP COLUMN IF EXISTS customer_id;
ALTER TABLE public.daily_banner_previews DROP COLUMN IF EXISTS customer_id;

-- Step 11: Drop old customer_id indexes
DROP INDEX IF EXISTS idx_articles_customer_id;
DROP INDEX IF EXISTS idx_youtube_channels_customer_id;
DROP INDEX IF EXISTS idx_article_banners_customer_id;
DROP INDEX IF EXISTS idx_notifications_customer_id;
DROP INDEX IF EXISTS idx_platform_connections_customer_id;
DROP INDEX IF EXISTS idx_publishing_queue_customer_id;
DROP INDEX IF EXISTS idx_reviews_customer_id;
DROP INDEX IF EXISTS idx_ai_service_usage_customer_id;
DROP INDEX IF EXISTS idx_youtube_api_keys_customer_id;
DROP INDEX IF EXISTS idx_daily_banner_previews_customer_id;

-- Step 12: Update functions to use user_id
CREATE OR REPLACE FUNCTION public.increment_preview_usage(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Update customer usage tracking
  UPDATE public.customers 
  SET articles_used_this_month = articles_used_this_month + 1
  WHERE user_id = p_user_id;
  
  -- Update billing plan usage if exists
  UPDATE public.billing_plans 
  SET articles_used_this_month = articles_used_this_month + 1
  WHERE user_id = p_user_id;
END;
$$;

-- Success message
SELECT 'User ID standardization migration completed successfully!' as status; 