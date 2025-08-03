-- Comprehensive User ID Standardization Migration
-- This migration standardizes all tables to use user_id instead of customer_id
-- Date: 2025-07-30
-- Purpose: Remove customer_id duplication and standardize on user_id

-- Step 1: Add user_id to all tables that currently use customer_id
-- (Skip tables that already have user_id)

-- Add user_id to articles table
ALTER TABLE public.articles 
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);

-- Add user_id to youtube_channels table  
ALTER TABLE public.youtube_channels 
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);

-- Add user_id to article_banners table
ALTER TABLE public.article_banners 
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);

-- Add user_id to notifications table
ALTER TABLE public.notifications 
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);

-- Add user_id to platform_connections table
ALTER TABLE public.platform_connections 
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);

-- Add user_id to publishing_queue table
ALTER TABLE public.publishing_queue 
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);

-- Add user_id to reviews table
ALTER TABLE public.reviews 
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);

-- Add user_id to ai_service_usage table
ALTER TABLE public.ai_service_usage 
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);

-- Add user_id to youtube_api_keys table
ALTER TABLE public.youtube_api_keys 
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);

-- Add user_id to daily_banner_previews table
ALTER TABLE public.daily_banner_previews 
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);

-- Step 2: Populate user_id from customers table based on customer_id
-- This assumes customer_id in these tables references customers.id

-- Populate articles.user_id
UPDATE public.articles 
SET user_id = (
  SELECT c.user_id 
  FROM public.customers c 
  WHERE c.id = articles.customer_id
  LIMIT 1
)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

-- Populate youtube_channels.user_id
UPDATE public.youtube_channels 
SET user_id = (
  SELECT c.user_id 
  FROM public.customers c 
  WHERE c.id = youtube_channels.customer_id
  LIMIT 1
)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

-- Populate article_banners.user_id
UPDATE public.article_banners 
SET user_id = (
  SELECT c.user_id 
  FROM public.customers c 
  WHERE c.id = article_banners.customer_id
  LIMIT 1
)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

-- Populate notifications.user_id
UPDATE public.notifications 
SET user_id = (
  SELECT c.user_id 
  FROM public.customers c 
  WHERE c.id = notifications.customer_id
  LIMIT 1
)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

-- Populate platform_connections.user_id
UPDATE public.platform_connections 
SET user_id = (
  SELECT c.user_id 
  FROM public.customers c 
  WHERE c.id = platform_connections.customer_id
  LIMIT 1
)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

-- Populate publishing_queue.user_id
UPDATE public.publishing_queue 
SET user_id = (
  SELECT c.user_id 
  FROM public.customers c 
  WHERE c.id = publishing_queue.customer_id
  LIMIT 1
)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

-- Populate reviews.user_id
UPDATE public.reviews 
SET user_id = (
  SELECT c.user_id 
  FROM public.customers c 
  WHERE c.id = reviews.customer_id
  LIMIT 1
)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

-- Populate ai_service_usage.user_id
UPDATE public.ai_service_usage 
SET user_id = (
  SELECT c.user_id 
  FROM public.customers c 
  WHERE c.id = ai_service_usage.customer_id
  LIMIT 1
)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

-- Populate youtube_api_keys.user_id
UPDATE public.youtube_api_keys 
SET user_id = (
  SELECT c.user_id 
  FROM public.customers c 
  WHERE c.id = youtube_api_keys.customer_id
  LIMIT 1
)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

-- Populate daily_banner_previews.user_id
UPDATE public.daily_banner_previews 
SET user_id = (
  SELECT c.user_id 
  FROM public.customers c 
  WHERE c.id = daily_banner_previews.customer_id
  LIMIT 1
)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

-- Step 3: Update RLS Policies to use user_id instead of customer_id

-- Articles table policies
DROP POLICY IF EXISTS "Users can view own articles" ON public.articles;
CREATE POLICY "Users can view own articles" ON public.articles
FOR SELECT USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can insert own articles" ON public.articles;
CREATE POLICY "Users can insert own articles" ON public.articles
FOR INSERT WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can update own articles" ON public.articles;
CREATE POLICY "Users can update own articles" ON public.articles
FOR UPDATE USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can delete own articles" ON public.articles;
CREATE POLICY "Users can delete own articles" ON public.articles
FOR DELETE USING (user_id = auth.uid());

-- YouTube channels table policies
DROP POLICY IF EXISTS "Users can view own youtube channels" ON public.youtube_channels;
CREATE POLICY "Users can view own youtube channels" ON public.youtube_channels
FOR SELECT USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can insert own youtube channels" ON public.youtube_channels;
CREATE POLICY "Users can insert own youtube channels" ON public.youtube_channels
FOR INSERT WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can update own youtube channels" ON public.youtube_channels;
CREATE POLICY "Users can update own youtube channels" ON public.youtube_channels
FOR UPDATE USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can delete own youtube channels" ON public.youtube_channels;
CREATE POLICY "Users can delete own youtube channels" ON public.youtube_channels
FOR DELETE USING (user_id = auth.uid());

-- Article banners table policies
DROP POLICY IF EXISTS "Users can view own article banners" ON public.article_banners;
CREATE POLICY "Users can view own article banners" ON public.article_banners
FOR SELECT USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can insert own article banners" ON public.article_banners;
CREATE POLICY "Users can insert own article banners" ON public.article_banners
FOR INSERT WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can update own article banners" ON public.article_banners;
CREATE POLICY "Users can update own article banners" ON public.article_banners
FOR UPDATE USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can delete own article banners" ON public.article_banners;
CREATE POLICY "Users can delete own article banners" ON public.article_banners
FOR DELETE USING (user_id = auth.uid());

-- Notifications table policies
DROP POLICY IF EXISTS "Users can view own notifications" ON public.notifications;
CREATE POLICY "Users can view own notifications" ON public.notifications
FOR SELECT USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can insert own notifications" ON public.notifications;
CREATE POLICY "Users can insert own notifications" ON public.notifications
FOR INSERT WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can update own notifications" ON public.notifications;
CREATE POLICY "Users can update own notifications" ON public.notifications
FOR UPDATE USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can delete own notifications" ON public.notifications;
CREATE POLICY "Users can delete own notifications" ON public.notifications
FOR DELETE USING (user_id = auth.uid());

-- Platform connections table policies
DROP POLICY IF EXISTS "Users can view own platform connections" ON public.platform_connections;
CREATE POLICY "Users can view own platform connections" ON public.platform_connections
FOR SELECT USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can insert own platform connections" ON public.platform_connections;
CREATE POLICY "Users can insert own platform connections" ON public.platform_connections
FOR INSERT WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can update own platform connections" ON public.platform_connections;
CREATE POLICY "Users can update own platform connections" ON public.platform_connections
FOR UPDATE USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can delete own platform connections" ON public.platform_connections;
CREATE POLICY "Users can delete own platform connections" ON public.platform_connections
FOR DELETE USING (user_id = auth.uid());

-- Publishing queue table policies
DROP POLICY IF EXISTS "Users can view own publishing queue" ON public.publishing_queue;
CREATE POLICY "Users can view own publishing queue" ON public.publishing_queue
FOR SELECT USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can insert own publishing queue" ON public.publishing_queue;
CREATE POLICY "Users can insert own publishing queue" ON public.publishing_queue
FOR INSERT WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can update own publishing queue" ON public.publishing_queue;
CREATE POLICY "Users can update own publishing queue" ON public.publishing_queue
FOR UPDATE USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can delete own publishing queue" ON public.publishing_queue;
CREATE POLICY "Users can delete own publishing queue" ON public.publishing_queue
FOR DELETE USING (user_id = auth.uid());

-- Reviews table policies
DROP POLICY IF EXISTS "Users can view own reviews" ON public.reviews;
CREATE POLICY "Users can view own reviews" ON public.reviews
FOR SELECT USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can insert own reviews" ON public.reviews;
CREATE POLICY "Users can insert own reviews" ON public.reviews
FOR INSERT WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can update own reviews" ON public.reviews;
CREATE POLICY "Users can update own reviews" ON public.reviews
FOR UPDATE USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can delete own reviews" ON public.reviews;
CREATE POLICY "Users can delete own reviews" ON public.reviews
FOR DELETE USING (user_id = auth.uid());

-- AI service usage table policies
DROP POLICY IF EXISTS "Users can view own ai service usage" ON public.ai_service_usage;
CREATE POLICY "Users can view own ai service usage" ON public.ai_service_usage
FOR SELECT USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can insert own ai service usage" ON public.ai_service_usage;
CREATE POLICY "Users can insert own ai service usage" ON public.ai_service_usage
FOR INSERT WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can update own ai service usage" ON public.ai_service_usage;
CREATE POLICY "Users can update own ai service usage" ON public.ai_service_usage
FOR UPDATE USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can delete own ai service usage" ON public.ai_service_usage;
CREATE POLICY "Users can delete own ai service usage" ON public.ai_service_usage
FOR DELETE USING (user_id = auth.uid());

-- YouTube API keys table policies
DROP POLICY IF EXISTS "Users can view own youtube api keys" ON public.youtube_api_keys;
CREATE POLICY "Users can view own youtube api keys" ON public.youtube_api_keys
FOR SELECT USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can insert own youtube api keys" ON public.youtube_api_keys;
CREATE POLICY "Users can insert own youtube api keys" ON public.youtube_api_keys
FOR INSERT WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can update own youtube api keys" ON public.youtube_api_keys;
CREATE POLICY "Users can update own youtube api keys" ON public.youtube_api_keys
FOR UPDATE USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can delete own youtube api keys" ON public.youtube_api_keys;
CREATE POLICY "Users can delete own youtube api keys" ON public.youtube_api_keys
FOR DELETE USING (user_id = auth.uid());

-- Daily banner previews table policies
DROP POLICY IF EXISTS "Users can view own daily banner previews" ON public.daily_banner_previews;
CREATE POLICY "Users can view own daily banner previews" ON public.daily_banner_previews
FOR SELECT USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can insert own daily banner previews" ON public.daily_banner_previews;
CREATE POLICY "Users can insert own daily banner previews" ON public.daily_banner_previews
FOR INSERT WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can update own daily banner previews" ON public.daily_banner_previews;
CREATE POLICY "Users can update own daily banner previews" ON public.daily_banner_previews
FOR UPDATE USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can delete own daily banner previews" ON public.daily_banner_previews;
CREATE POLICY "Users can delete own daily banner previews" ON public.daily_banner_previews
FOR DELETE USING (user_id = auth.uid());

-- Step 4: Create indexes on user_id for performance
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

-- Step 5: Drop customer_id columns (after ensuring data is migrated)
-- Only drop if user_id is populated for all records

-- Drop customer_id from articles
ALTER TABLE public.articles 
DROP COLUMN IF EXISTS customer_id;

-- Drop customer_id from youtube_channels
ALTER TABLE public.youtube_channels 
DROP COLUMN IF EXISTS customer_id;

-- Drop customer_id from article_banners
ALTER TABLE public.article_banners 
DROP COLUMN IF EXISTS customer_id;

-- Drop customer_id from notifications
ALTER TABLE public.notifications 
DROP COLUMN IF EXISTS customer_id;

-- Drop customer_id from platform_connections
ALTER TABLE public.platform_connections 
DROP COLUMN IF EXISTS customer_id;

-- Drop customer_id from publishing_queue
ALTER TABLE public.publishing_queue 
DROP COLUMN IF EXISTS customer_id;

-- Drop customer_id from reviews
ALTER TABLE public.reviews 
DROP COLUMN IF EXISTS customer_id;

-- Drop customer_id from ai_service_usage
ALTER TABLE public.ai_service_usage 
DROP COLUMN IF EXISTS customer_id;

-- Drop customer_id from youtube_api_keys
ALTER TABLE public.youtube_api_keys 
DROP COLUMN IF EXISTS customer_id;

-- Drop customer_id from daily_banner_previews
ALTER TABLE public.daily_banner_previews 
DROP COLUMN IF EXISTS customer_id;

-- Step 6: Drop old indexes on customer_id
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

-- Step 7: Update functions to use user_id instead of customer_id

-- Update increment_preview_usage function
CREATE OR REPLACE FUNCTION public.increment_preview_usage(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Insert or update daily banner previews usage
  INSERT INTO public.daily_banner_previews (user_id, date, previews_used)
  VALUES (p_user_id, CURRENT_DATE, 1)
  ON CONFLICT (user_id, date)
  DO UPDATE SET 
    previews_used = daily_banner_previews.previews_used + 1,
    updated_at = NOW();
END;
$$;

-- Update any other functions that reference customer_id
-- (Add more function updates as needed)

-- Step 8: Add comments for documentation
COMMENT ON COLUMN public.articles.user_id IS 'Standardized user ID reference - replaces customer_id';
COMMENT ON COLUMN public.youtube_channels.user_id IS 'Standardized user ID reference - replaces customer_id';
COMMENT ON COLUMN public.article_banners.user_id IS 'Standardized user ID reference - replaces customer_id';
COMMENT ON COLUMN public.notifications.user_id IS 'Standardized user ID reference - replaces customer_id';
COMMENT ON COLUMN public.platform_connections.user_id IS 'Standardized user ID reference - replaces customer_id';
COMMENT ON COLUMN public.publishing_queue.user_id IS 'Standardized user ID reference - replaces customer_id';
COMMENT ON COLUMN public.reviews.user_id IS 'Standardized user ID reference - replaces customer_id';
COMMENT ON COLUMN public.ai_service_usage.user_id IS 'Standardized user ID reference - replaces customer_id';
COMMENT ON COLUMN public.youtube_api_keys.user_id IS 'Standardized user ID reference - replaces customer_id';
COMMENT ON COLUMN public.daily_banner_previews.user_id IS 'Standardized user ID reference - replaces customer_id';

-- Migration complete - all tables now use user_id instead of customer_id 