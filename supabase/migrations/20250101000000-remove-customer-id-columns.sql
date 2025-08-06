-- Remove customer_id columns from all tables
-- This migration removes all customer_id references and replaces them with user_id

-- Drop foreign key constraints first
ALTER TABLE IF EXISTS ai_service_usage DROP CONSTRAINT IF EXISTS ai_service_usage_customer_id_fkey;
ALTER TABLE IF EXISTS approval_audit_log DROP CONSTRAINT IF EXISTS approval_audit_log_customer_id_fkey;
ALTER TABLE IF EXISTS article_banners DROP CONSTRAINT IF EXISTS article_banners_customer_id_fkey;
ALTER TABLE IF EXISTS article_previews DROP CONSTRAINT IF EXISTS article_previews_customer_id_fkey;
ALTER TABLE IF EXISTS articles DROP CONSTRAINT IF EXISTS articles_customer_id_fkey;
ALTER TABLE IF EXISTS notifications DROP CONSTRAINT IF EXISTS notifications_customer_id_fkey;
ALTER TABLE IF EXISTS platform_connections DROP CONSTRAINT IF EXISTS platform_connections_customer_id_fkey;
ALTER TABLE IF EXISTS publishing_logs DROP CONSTRAINT IF EXISTS publishing_logs_customer_id_fkey;
ALTER TABLE IF EXISTS publishing_queue DROP CONSTRAINT IF EXISTS publishing_queue_customer_id_fkey;
ALTER TABLE IF EXISTS reviews DROP CONSTRAINT IF EXISTS reviews_customer_id_fkey;
ALTER TABLE IF EXISTS seo_keywords DROP CONSTRAINT IF EXISTS seo_keywords_customer_id_fkey;
ALTER TABLE IF EXISTS support_tickets DROP CONSTRAINT IF EXISTS support_tickets_customer_id_fkey;
ALTER TABLE IF EXISTS token_transactions DROP CONSTRAINT IF EXISTS token_transactions_customer_id_fkey;
ALTER TABLE IF EXISTS youtube_channels DROP CONSTRAINT IF EXISTS youtube_channels_customer_id_fkey;

-- Drop indexes on customer_id columns
DROP INDEX IF EXISTS idx_ai_service_usage_customer_id;
DROP INDEX IF EXISTS idx_approval_audit_log_customer_id;
DROP INDEX IF EXISTS idx_article_banners_customer_id;
DROP INDEX IF EXISTS idx_article_previews_customer_id;
DROP INDEX IF EXISTS idx_articles_customer_id;
DROP INDEX IF EXISTS idx_notifications_customer_id;
DROP INDEX IF EXISTS idx_platform_connections_customer_id;
DROP INDEX IF EXISTS idx_publishing_logs_customer_id;
DROP INDEX IF EXISTS idx_publishing_queue_customer_id;
DROP INDEX IF EXISTS idx_reviews_customer_id;
DROP INDEX IF EXISTS idx_seo_keywords_customer_id;
DROP INDEX IF EXISTS idx_support_tickets_customer_id;
DROP INDEX IF EXISTS idx_token_transactions_customer_id;
DROP INDEX IF EXISTS idx_youtube_channels_customer_id;

-- Remove customer_id columns from all tables
ALTER TABLE IF EXISTS ai_service_usage DROP COLUMN IF EXISTS customer_id;
ALTER TABLE IF EXISTS approval_audit_log DROP COLUMN IF EXISTS customer_id;
ALTER TABLE IF EXISTS article_banners DROP COLUMN IF EXISTS customer_id;
ALTER TABLE IF EXISTS article_previews DROP COLUMN IF EXISTS customer_id;
ALTER TABLE IF EXISTS articles DROP COLUMN IF EXISTS customer_id;
ALTER TABLE IF EXISTS notifications DROP COLUMN IF EXISTS customer_id;
ALTER TABLE IF EXISTS platform_connections DROP COLUMN IF EXISTS customer_id;
ALTER TABLE IF EXISTS publishing_logs DROP COLUMN IF EXISTS customer_id;
ALTER TABLE IF EXISTS publishing_queue DROP COLUMN IF EXISTS customer_id;
ALTER TABLE IF EXISTS reviews DROP COLUMN IF EXISTS customer_id;
ALTER TABLE IF EXISTS seo_keywords DROP COLUMN IF EXISTS customer_id;
ALTER TABLE IF EXISTS support_tickets DROP COLUMN IF EXISTS customer_id;
ALTER TABLE IF EXISTS token_transactions DROP COLUMN IF EXISTS customer_id;
ALTER TABLE IF EXISTS youtube_channels DROP COLUMN IF EXISTS customer_id;

-- Ensure user_id columns exist and are properly indexed
CREATE INDEX IF NOT EXISTS idx_ai_service_usage_user_id ON ai_service_usage(user_id);
CREATE INDEX IF NOT EXISTS idx_approval_audit_log_user_id ON approval_audit_log(user_id);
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
CREATE INDEX IF NOT EXISTS idx_youtube_channels_user_id ON youtube_channels(user_id);

-- Update RLS policies to use user_id instead of customer_id
-- Note: This assumes RLS policies are already updated to use user_id
-- If not, they should be updated separately

COMMENT ON TABLE ai_service_usage IS 'Updated to use user_id instead of customer_id';
COMMENT ON TABLE approval_audit_log IS 'Updated to use user_id instead of customer_id';
COMMENT ON TABLE article_banners IS 'Updated to use user_id instead of customer_id';
COMMENT ON TABLE article_previews IS 'Updated to use user_id instead of customer_id';
COMMENT ON TABLE articles IS 'Updated to use user_id instead of customer_id';
COMMENT ON TABLE notifications IS 'Updated to use user_id instead of customer_id';
COMMENT ON TABLE platform_connections IS 'Updated to use user_id instead of customer_id';
COMMENT ON TABLE publishing_logs IS 'Updated to use user_id instead of customer_id';
COMMENT ON TABLE publishing_queue IS 'Updated to use user_id instead of customer_id';
COMMENT ON TABLE reviews IS 'Updated to use user_id instead of customer_id';
COMMENT ON TABLE seo_keywords IS 'Updated to use user_id instead of customer_id';
COMMENT ON TABLE support_tickets IS 'Updated to use user_id instead of customer_id';
COMMENT ON TABLE token_transactions IS 'Updated to use user_id instead of customer_id';
COMMENT ON TABLE youtube_channels IS 'Updated to use user_id instead of customer_id'; 