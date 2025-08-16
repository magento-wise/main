-- Enhanced Pipeline Dashboard - Index Creation Script
-- IMPORTANT: This script must be run OUTSIDE of a transaction block
-- Run each CREATE INDEX statement individually in the Supabase SQL Editor

-- Check if indexes already exist before creating them
SELECT 'Checking existing indexes...' as status;

-- Check for existing indexes
SELECT indexname, tablename 
FROM pg_indexes 
WHERE tablename IN ('article_previews', 'articles')
AND indexname LIKE 'idx_%'
ORDER BY indexname;

-- Create indexes one by one (run each statement separately)

-- 1. Index for article_previews user, status, priority, and created_at
-- Run this statement:
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_article_previews_user_status_priority 
ON article_previews(user_id, status, priority, created_at DESC);

-- 2. Index for articles customer, workflow_stage, priority, and created_at
-- Run this statement:
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_articles_customer_workflow_priority 
ON articles(customer_id, workflow_stage, priority, created_at DESC);

-- 3. Index for article_previews AI confidence scores
-- Run this statement:
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_article_previews_ai_confidence 
ON article_previews(ai_confidence_score DESC) WHERE ai_confidence_score > 0;

-- 4. GIN index for articles tags array
-- Run this statement:
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_articles_tags 
ON articles USING GIN(tags);

-- 5. Index for articles processing time
-- Run this statement:
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_articles_processing_time 
ON articles(processing_time_seconds DESC) WHERE processing_time_seconds IS NOT NULL;

-- 6. Index for articles SEO scores
-- Run this statement:
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_articles_seo_score 
ON articles(seo_score DESC) WHERE seo_score > 0;

-- 7. Index for articles word count
-- Run this statement:
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_articles_word_count 
ON articles(word_count DESC) WHERE word_count IS NOT NULL;

-- 8. Index for articles customer tier
-- Run this statement:
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_articles_customer_tier 
ON articles(customer_tier, created_at DESC);

-- 9. Index for article_previews customer tier
-- Run this statement:
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_article_previews_customer_tier 
ON article_previews(customer_tier, created_at DESC);

-- 10. Index for articles priority
-- Run this statement:
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_articles_priority 
ON articles(priority, created_at DESC);

-- 11. Index for article_previews priority
-- Run this statement:
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_article_previews_priority 
ON article_previews(priority, created_at DESC);

-- Verify all indexes were created
SELECT 'Verifying created indexes...' as status;

SELECT indexname, tablename, indexdef
FROM pg_indexes 
WHERE tablename IN ('article_previews', 'articles')
AND indexname LIKE 'idx_%'
ORDER BY indexname;

-- Show index usage statistics (if available)
SELECT 'Index usage statistics:' as status;

SELECT 
    schemaname,
    tablename,
    indexname,
    idx_scan as scans,
    idx_tup_read as tuples_read,
    idx_tup_fetch as tuples_fetched
FROM pg_stat_user_indexes 
WHERE tablename IN ('article_previews', 'articles')
AND indexname LIKE 'idx_%'
ORDER BY idx_scan DESC;
