-- Comprehensive migration to replace all customer_id columns with user_id
-- This migration updates all tables to use user_id instead of customer_id

-- Step 1: Add user_id columns to all tables that currently have customer_id
ALTER TABLE ai_service_usage ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE article_banners ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE article_previews ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE platform_connections ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE publishing_logs ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE publishing_queue ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE seo_keywords ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE support_tickets ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE token_transactions ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE user_banner_settings ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

-- Step 2: Populate user_id columns from customers table
UPDATE ai_service_usage SET user_id = customers.user_id 
FROM customers WHERE ai_service_usage.customer_id = customers.id;

UPDATE article_banners SET user_id = customers.user_id 
FROM customers WHERE article_banners.customer_id = customers.id;

UPDATE article_previews SET user_id = customers.user_id 
FROM customers WHERE article_previews.customer_id = customers.id;

UPDATE articles SET user_id = customers.user_id 
FROM customers WHERE articles.customer_id = customers.id;

UPDATE notifications SET user_id = customers.user_id 
FROM customers WHERE notifications.customer_id = customers.id;

UPDATE platform_connections SET user_id = customers.user_id 
FROM customers WHERE platform_connections.customer_id = customers.id;

UPDATE publishing_logs SET user_id = customers.user_id 
FROM customers WHERE publishing_logs.customer_id = customers.id;

UPDATE publishing_queue SET user_id = customers.user_id 
FROM customers WHERE publishing_queue.customer_id = customers.id;

UPDATE reviews SET user_id = customers.user_id 
FROM customers WHERE reviews.customer_id = customers.id;

UPDATE seo_keywords SET user_id = customers.user_id 
FROM customers WHERE seo_keywords.customer_id = customers.id;

UPDATE support_tickets SET user_id = customers.user_id 
FROM customers WHERE support_tickets.customer_id = customers.id;

UPDATE token_transactions SET user_id = customers.user_id 
FROM customers WHERE token_transactions.customer_id = customers.id;

UPDATE user_banner_settings SET user_id = customers.user_id 
FROM customers WHERE user_banner_settings.customer_id = customers.id;

-- Step 3: Make user_id columns NOT NULL where appropriate
ALTER TABLE ai_service_usage ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE article_banners ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE article_previews ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE articles ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE notifications ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE platform_connections ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE publishing_logs ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE publishing_queue ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE reviews ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE seo_keywords ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE support_tickets ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE token_transactions ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE user_banner_settings ALTER COLUMN user_id SET NOT NULL;

-- Step 4: Drop customer_id columns
ALTER TABLE ai_service_usage DROP COLUMN IF EXISTS customer_id;
ALTER TABLE article_banners DROP COLUMN IF EXISTS customer_id;
ALTER TABLE article_previews DROP COLUMN IF EXISTS customer_id;
ALTER TABLE articles DROP COLUMN IF EXISTS customer_id;
ALTER TABLE notifications DROP COLUMN IF EXISTS customer_id;
ALTER TABLE platform_connections DROP COLUMN IF EXISTS customer_id;
ALTER TABLE publishing_logs DROP COLUMN IF EXISTS customer_id;
ALTER TABLE publishing_queue DROP COLUMN IF EXISTS customer_id;
ALTER TABLE reviews DROP COLUMN IF EXISTS customer_id;
ALTER TABLE seo_keywords DROP COLUMN IF EXISTS customer_id;
ALTER TABLE support_tickets DROP COLUMN IF EXISTS customer_id;
ALTER TABLE token_transactions DROP COLUMN IF EXISTS customer_id;
ALTER TABLE user_banner_settings DROP COLUMN IF EXISTS customer_id;

-- Step 5: Update RLS policies to use user_id instead of customer_id
-- Drop existing policies
DROP POLICY IF EXISTS "Users can view their own ai_service_usage" ON ai_service_usage;
DROP POLICY IF EXISTS "Users can insert their own ai_service_usage" ON ai_service_usage;
DROP POLICY IF EXISTS "Users can update their own ai_service_usage" ON ai_service_usage;

DROP POLICY IF EXISTS "Users can view their own article_banners" ON article_banners;
DROP POLICY IF EXISTS "Users can insert their own article_banners" ON article_banners;
DROP POLICY IF EXISTS "Users can update their own article_banners" ON article_banners;

DROP POLICY IF EXISTS "Users can view their own notifications" ON notifications;
DROP POLICY IF EXISTS "Users can insert their own notifications" ON notifications;
DROP POLICY IF EXISTS "Users can update their own notifications" ON notifications;

DROP POLICY IF EXISTS "Users can view their own platform_connections" ON platform_connections;
DROP POLICY IF EXISTS "Users can insert their own platform_connections" ON platform_connections;
DROP POLICY IF EXISTS "Users can update their own platform_connections" ON platform_connections;

DROP POLICY IF EXISTS "Users can view their own publishing_logs" ON publishing_logs;
DROP POLICY IF EXISTS "Users can insert their own publishing_logs" ON publishing_logs;
DROP POLICY IF EXISTS "Users can update their own publishing_logs" ON publishing_logs;

DROP POLICY IF EXISTS "Users can view their own publishing_queue" ON publishing_queue;
DROP POLICY IF EXISTS "Users can insert their own publishing_queue" ON publishing_queue;
DROP POLICY IF EXISTS "Users can update their own publishing_queue" ON publishing_queue;

DROP POLICY IF EXISTS "Users can view their own reviews" ON reviews;
DROP POLICY IF EXISTS "Users can insert their own reviews" ON reviews;
DROP POLICY IF EXISTS "Users can update their own reviews" ON reviews;

DROP POLICY IF EXISTS "Users can view their own seo_keywords" ON seo_keywords;
DROP POLICY IF EXISTS "Users can insert their own seo_keywords" ON seo_keywords;
DROP POLICY IF EXISTS "Users can update their own seo_keywords" ON seo_keywords;

DROP POLICY IF EXISTS "Users can view their own support_tickets" ON support_tickets;
DROP POLICY IF EXISTS "Users can insert their own support_tickets" ON support_tickets;
DROP POLICY IF EXISTS "Users can update their own support_tickets" ON support_tickets;

DROP POLICY IF EXISTS "Users can view their own token_transactions" ON token_transactions;
DROP POLICY IF EXISTS "Users can insert their own token_transactions" ON token_transactions;
DROP POLICY IF EXISTS "Users can update their own token_transactions" ON token_transactions;

DROP POLICY IF EXISTS "Users can view their own user_banner_settings" ON user_banner_settings;
DROP POLICY IF EXISTS "Users can insert their own user_banner_settings" ON user_banner_settings;
DROP POLICY IF EXISTS "Users can update their own user_banner_settings" ON user_banner_settings;

-- Create new policies using user_id
CREATE POLICY "Users can view their own ai_service_usage" ON ai_service_usage FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Users can insert their own ai_service_usage" ON ai_service_usage FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can update their own ai_service_usage" ON ai_service_usage FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "Users can view their own article_banners" ON article_banners FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Users can insert their own article_banners" ON article_banners FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can update their own article_banners" ON article_banners FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "Users can view their own notifications" ON notifications FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Users can insert their own notifications" ON notifications FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can update their own notifications" ON notifications FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "Users can view their own platform_connections" ON platform_connections FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Users can insert their own platform_connections" ON platform_connections FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can update their own platform_connections" ON platform_connections FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "Users can view their own publishing_logs" ON publishing_logs FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Users can insert their own publishing_logs" ON publishing_logs FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can update their own publishing_logs" ON publishing_logs FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "Users can view their own publishing_queue" ON publishing_queue FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Users can insert their own publishing_queue" ON publishing_queue FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can update their own publishing_queue" ON publishing_queue FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "Users can view their own reviews" ON reviews FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Users can insert their own reviews" ON reviews FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can update their own reviews" ON reviews FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "Users can view their own seo_keywords" ON seo_keywords FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Users can insert their own seo_keywords" ON seo_keywords FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can update their own seo_keywords" ON seo_keywords FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "Users can view their own support_tickets" ON support_tickets FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Users can insert their own support_tickets" ON support_tickets FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can update their own support_tickets" ON support_tickets FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "Users can view their own token_transactions" ON token_transactions FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Users can insert their own token_transactions" ON token_transactions FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can update their own token_transactions" ON token_transactions FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "Users can view their own user_banner_settings" ON user_banner_settings FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Users can insert their own user_banner_settings" ON user_banner_settings FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can update their own user_banner_settings" ON user_banner_settings FOR UPDATE USING (user_id = auth.uid());

-- Step 6: Create indexes on user_id columns for performance
CREATE INDEX IF NOT EXISTS idx_ai_service_usage_user_id ON ai_service_usage(user_id);
CREATE INDEX IF NOT EXISTS idx_article_banners_user_id ON article_banners(user_id);
CREATE INDEX IF NOT EXISTS idx_article_previews_user_id ON article_previews(user_id);
CREATE INDEX IF NOT EXISTS idx_articles_user_id ON articles(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_platform_connections_user_id ON platform_connections(user_id);
CREATE INDEX IF NOT EXISTS idx_publishing_logs_user_id ON publishing_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_publishing_queue_user_id ON publishing_queue(user_id);
CREATE INDEX IF NOT EXISTS idx_reviews_user_id ON reviews(user_id);
CREATE INDEX IF NOT EXISTS idx_seo_keywords_user_id ON seo_keywords(user_id);
CREATE INDEX IF NOT EXISTS idx_support_tickets_user_id ON support_tickets(user_id);
CREATE INDEX IF NOT EXISTS idx_token_transactions_user_id ON token_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_banner_settings_user_id ON user_banner_settings(user_id);

-- Step 7: Update any functions that reference customer_id to use user_id
-- This will be handled in separate function-specific migrations

SELECT 'Migration completed: All tables now use user_id instead of customer_id' as status;
