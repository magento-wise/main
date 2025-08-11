-- Fix customer_id to user_id migration
-- This script replaces all customer_id columns with user_id columns

-- Step 1: Add user_id columns to all tables that currently have customer_id
ALTER TABLE ai_service_usage ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE article_banners ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE article_previews ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE platform_connections ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE publishing_logs ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE user_prompts ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE youtube_channels ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

-- Step 2: Populate user_id columns from the customers table
UPDATE ai_service_usage SET user_id = customers.user_id FROM customers WHERE ai_service_usage.customer_id = customers.id;
UPDATE article_banners SET user_id = customers.user_id FROM customers WHERE article_banners.customer_id = customers.id;
UPDATE article_previews SET user_id = customers.user_id FROM customers WHERE article_previews.customer_id = customers.id;
UPDATE articles SET user_id = customers.user_id FROM customers WHERE articles.customer_id = customers.id;
UPDATE notifications SET user_id = customers.user_id FROM customers WHERE notifications.customer_id = customers.id;
UPDATE platform_connections SET user_id = customers.user_id FROM customers WHERE platform_connections.customer_id = customers.id;
UPDATE publishing_logs SET user_id = customers.user_id FROM customers WHERE publishing_logs.customer_id = customers.id;
UPDATE user_prompts SET user_id = customers.user_id FROM customers WHERE user_prompts.customer_id = customers.id;
UPDATE youtube_channels SET user_id = customers.user_id FROM customers WHERE youtube_channels.customer_id = customers.id;

-- Step 3: Drop customer_id columns
ALTER TABLE ai_service_usage DROP COLUMN IF EXISTS customer_id;
ALTER TABLE article_banners DROP COLUMN IF EXISTS customer_id;
ALTER TABLE article_previews DROP COLUMN IF EXISTS customer_id;
ALTER TABLE articles DROP COLUMN IF EXISTS customer_id;
ALTER TABLE notifications DROP COLUMN IF EXISTS customer_id;
ALTER TABLE platform_connections DROP COLUMN IF EXISTS customer_id;
ALTER TABLE publishing_logs DROP COLUMN IF EXISTS customer_id;
ALTER TABLE user_prompts DROP COLUMN IF EXISTS customer_id;
ALTER TABLE youtube_channels DROP COLUMN IF EXISTS customer_id;

-- Step 4: Update RLS policies to use user_id
-- Drop existing policies that reference customer_id
DROP POLICY IF EXISTS "Users can view their own articles" ON articles;
DROP POLICY IF EXISTS "Users can insert their own articles" ON articles;
DROP POLICY IF EXISTS "Users can update their own articles" ON articles;
DROP POLICY IF EXISTS "Users can delete their own articles" ON articles;

-- Create new policies using user_id
CREATE POLICY "Users can view their own articles" ON articles
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own articles" ON articles
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own articles" ON articles
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own articles" ON articles
    FOR DELETE USING (auth.uid() = user_id);

-- Step 5: Create indexes on user_id columns
CREATE INDEX IF NOT EXISTS idx_ai_service_usage_user_id ON ai_service_usage(user_id);
CREATE INDEX IF NOT EXISTS idx_article_banners_user_id ON article_banners(user_id);
CREATE INDEX IF NOT EXISTS idx_article_previews_user_id ON article_previews(user_id);
CREATE INDEX IF NOT EXISTS idx_articles_user_id ON articles(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_platform_connections_user_id ON platform_connections(user_id);
CREATE INDEX IF NOT EXISTS idx_publishing_logs_user_id ON publishing_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_user_prompts_user_id ON user_prompts(user_id);
CREATE INDEX IF NOT EXISTS idx_youtube_channels_user_id ON youtube_channels(user_id);

-- Step 6: Fix the approve_preview_safely function
DROP FUNCTION IF EXISTS public.approve_preview_safely(uuid);

CREATE OR REPLACE FUNCTION public.approve_preview_safely(preview_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  preview_record RECORD;
  customer_record RECORD;
  result_data JSONB;
BEGIN
  -- Get the preview record
  SELECT * INTO preview_record
  FROM public.article_previews 
  WHERE id = preview_id
  AND status = 'pending'
  AND user_id = auth.uid();

  -- Check if preview was found and belongs to current user
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Preview not found or already processed';
  END IF;

  -- Get customer record to validate access (using user_id, not id)
  SELECT * INTO customer_record
  FROM public.customers 
  WHERE user_id = preview_record.user_id;

  -- Check if customer was found
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Customer with user_id % not found', preview_record.user_id;
  END IF;

  -- Call the clean approval function
  SELECT approve_and_generate_article(preview_id) INTO result_data;
  
  RETURN result_data;
END;
$$;
