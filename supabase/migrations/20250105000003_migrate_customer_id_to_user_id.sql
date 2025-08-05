-- Comprehensive migration to change customer_id to user_id
-- This migration updates all tables to use user_id instead of customer_id

-- 1. Update youtube_channels table
ALTER TABLE youtube_channels 
RENAME COLUMN customer_id TO user_id;

-- Update the foreign key constraint
ALTER TABLE youtube_channels 
DROP CONSTRAINT IF EXISTS youtube_channels_customer_id_fkey;

ALTER TABLE youtube_channels 
ADD CONSTRAINT youtube_channels_user_id_fkey 
FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- 2. Update articles table
ALTER TABLE articles 
RENAME COLUMN customer_id TO user_id;

-- Update the foreign key constraint
ALTER TABLE articles 
DROP CONSTRAINT IF EXISTS articles_customer_id_fkey;

ALTER TABLE articles 
ADD CONSTRAINT articles_user_id_fkey 
FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- 3. Update article_previews table
ALTER TABLE article_previews 
RENAME COLUMN customer_id TO user_id;

-- Update the foreign key constraint
ALTER TABLE article_previews 
DROP CONSTRAINT IF EXISTS article_previews_customer_id_fkey;

ALTER TABLE article_previews 
ADD CONSTRAINT article_previews_user_id_fkey 
FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- 4. Update article_banners table
ALTER TABLE article_banners 
RENAME COLUMN customer_id TO user_id;

-- Update the foreign key constraint
ALTER TABLE article_banners 
DROP CONSTRAINT IF EXISTS article_banners_customer_id_fkey;

ALTER TABLE article_banners 
ADD CONSTRAINT article_banners_user_id_fkey 
FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- 5. Update ai_service_usage table
ALTER TABLE ai_service_usage 
RENAME COLUMN customer_id TO user_id;

-- Update the foreign key constraint
ALTER TABLE ai_service_usage 
DROP CONSTRAINT IF EXISTS ai_service_usage_customer_id_fkey;

ALTER TABLE ai_service_usage 
ADD CONSTRAINT ai_service_usage_user_id_fkey 
FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- 6. Update historical_processing_log table (if it exists)
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'historical_processing_log' AND column_name = 'customer_id') THEN
        ALTER TABLE historical_processing_log RENAME COLUMN customer_id TO user_id;
    END IF;
END $$;

-- 7. Update approval_audit_log table (if it exists)
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'approval_audit_log' AND column_name = 'customer_id') THEN
        ALTER TABLE approval_audit_log RENAME COLUMN customer_id TO user_id;
    END IF;
END $$;

-- 8. Update processing_events table (if it exists)
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'processing_events' AND column_name = 'customer_id') THEN
        ALTER TABLE processing_events RENAME COLUMN customer_id TO user_id;
    END IF;
END $$;

-- 9. Update custom_instructions table (if it exists)
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'custom_instructions' AND column_name = 'customer_id') THEN
        ALTER TABLE custom_instructions RENAME COLUMN customer_id TO user_id;
    END IF;
END $$;

-- 10. Update banner_settings table (if it exists)
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'banner_settings' AND column_name = 'customer_id') THEN
        ALTER TABLE banner_settings RENAME COLUMN customer_id TO user_id;
    END IF;
END $$;

-- 11. Update support_tickets table (if it exists)
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'support_tickets' AND column_name = 'customer_id') THEN
        ALTER TABLE support_tickets RENAME COLUMN customer_id TO user_id;
    END IF;
END $$;

-- Update indexes to reflect the new column names
-- Drop old indexes
DROP INDEX IF EXISTS idx_youtube_channels_customer_id;
DROP INDEX IF EXISTS idx_articles_customer_id;
DROP INDEX IF EXISTS idx_article_previews_customer_id;
DROP INDEX IF EXISTS idx_article_banners_customer_id;
DROP INDEX IF EXISTS idx_ai_service_usage_customer_id;

-- Create new indexes
CREATE INDEX IF NOT EXISTS idx_youtube_channels_user_id ON youtube_channels(user_id);
CREATE INDEX IF NOT EXISTS idx_articles_user_id ON articles(user_id);
CREATE INDEX IF NOT EXISTS idx_article_previews_user_id ON article_previews(user_id);
CREATE INDEX IF NOT EXISTS idx_article_banners_user_id ON article_banners(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_service_usage_user_id ON ai_service_usage(user_id);

-- Update RLS policies to use user_id instead of customer_id
-- Drop old policies
DROP POLICY IF EXISTS "Users can view their own youtube channels" ON youtube_channels;
DROP POLICY IF EXISTS "Users can insert their own youtube channels" ON youtube_channels;
DROP POLICY IF EXISTS "Users can update their own youtube channels" ON youtube_channels;
DROP POLICY IF EXISTS "Users can delete their own youtube channels" ON youtube_channels;

-- Create new policies for youtube_channels
CREATE POLICY "Users can view their own youtube channels" ON youtube_channels
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own youtube channels" ON youtube_channels
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own youtube channels" ON youtube_channels
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own youtube channels" ON youtube_channels
    FOR DELETE USING (auth.uid() = user_id);

-- Update policies for articles
DROP POLICY IF EXISTS "Users can view their own articles" ON articles;
DROP POLICY IF EXISTS "Users can insert their own articles" ON articles;
DROP POLICY IF EXISTS "Users can update their own articles" ON articles;
DROP POLICY IF EXISTS "Users can delete their own articles" ON articles;

CREATE POLICY "Users can view their own articles" ON articles
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own articles" ON articles
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own articles" ON articles
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own articles" ON articles
    FOR DELETE USING (auth.uid() = user_id);

-- Update policies for article_previews
DROP POLICY IF EXISTS "Users can view their own article previews" ON article_previews;
DROP POLICY IF EXISTS "Users can insert their own article previews" ON article_previews;
DROP POLICY IF EXISTS "Users can update their own article previews" ON article_previews;
DROP POLICY IF EXISTS "Users can delete their own article previews" ON article_previews;

CREATE POLICY "Users can view their own article previews" ON article_previews
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own article previews" ON article_previews
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own article previews" ON article_previews
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own article previews" ON article_previews
    FOR DELETE USING (auth.uid() = user_id);

-- Update policies for article_banners
DROP POLICY IF EXISTS "Users can view their own article banners" ON article_banners;
DROP POLICY IF EXISTS "Users can insert their own article banners" ON article_banners;
DROP POLICY IF EXISTS "Users can update their own article banners" ON article_banners;
DROP POLICY IF EXISTS "Users can delete their own article banners" ON article_banners;

CREATE POLICY "Users can view their own article banners" ON article_banners
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own article banners" ON article_banners
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own article banners" ON article_banners
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own article banners" ON article_banners
    FOR DELETE USING (auth.uid() = user_id);

-- Update policies for ai_service_usage
DROP POLICY IF EXISTS "Users can view their own ai service usage" ON ai_service_usage;
DROP POLICY IF EXISTS "Users can insert their own ai service usage" ON ai_service_usage;
DROP POLICY IF EXISTS "Users can update their own ai service usage" ON ai_service_usage;
DROP POLICY IF EXISTS "Users can delete their own ai service usage" ON ai_service_usage;

CREATE POLICY "Users can view their own ai service usage" ON ai_service_usage
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own ai service usage" ON ai_service_usage
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own ai service usage" ON ai_service_usage
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own ai service usage" ON ai_service_usage
    FOR DELETE USING (auth.uid() = user_id);

-- Add comments to document the changes
COMMENT ON COLUMN youtube_channels.user_id IS 'Reference to the user (previously customer_id)';
COMMENT ON COLUMN articles.user_id IS 'Reference to the user (previously customer_id)';
COMMENT ON COLUMN article_previews.user_id IS 'Reference to the user (previously customer_id)';
COMMENT ON COLUMN article_banners.user_id IS 'Reference to the user (previously customer_id)';
COMMENT ON COLUMN ai_service_usage.user_id IS 'Reference to the user (previously customer_id)'; 