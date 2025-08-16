-- Enhanced Pipeline Dashboard - Missing Indexes Only
-- This script adds ONLY the indexes needed for the enhanced pipeline dashboard
-- Run each CREATE INDEX statement individually in the Supabase SQL Editor

-- Check current indexes first
SELECT 'Current indexes on article_previews and articles:' as status;

SELECT indexname, tablename 
FROM pg_indexes 
WHERE tablename IN ('article_previews', 'articles')
ORDER BY tablename, indexname;

-- ============================================================================
-- ADD ONLY THE MISSING INDEXES FOR ENHANCED PIPELINE DASHBOARD
-- ============================================================================

-- 1. Priority-based filtering for article_previews (NEW FEATURE)
-- Run this statement:
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_article_previews_priority_filter 
ON article_previews(priority, created_at DESC) WHERE priority IS NOT NULL;

-- 2. AI confidence score filtering for article_previews (NEW FEATURE)
-- Run this statement:
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_article_previews_ai_confidence_filter 
ON article_previews(ai_confidence_score DESC, created_at DESC) WHERE ai_confidence_score > 0;

-- 3. Customer tier filtering for article_previews (NEW FEATURE)
-- Run this statement:
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_article_previews_customer_tier_filter 
ON article_previews(customer_tier, created_at DESC) WHERE customer_tier IS NOT NULL;

-- 4. Priority-based filtering for articles (NEW FEATURE)
-- Run this statement:
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_articles_priority_filter 
ON articles(priority, created_at DESC) WHERE priority IS NOT NULL;

-- 5. Customer tier filtering for articles (NEW FEATURE)
-- Run this statement:
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_articles_customer_tier_filter 
ON articles(customer_tier, created_at DESC) WHERE customer_tier IS NOT NULL;

-- 6. Processing time analytics for articles (NEW FEATURE)
-- Run this statement:
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_articles_processing_time_analytics 
ON articles(processing_time_seconds DESC, created_at DESC) WHERE processing_time_seconds IS NOT NULL;

-- 7. SEO score filtering for articles (NEW FEATURE)
-- Run this statement:
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_articles_seo_score_filter 
ON articles(seo_score DESC, created_at DESC) WHERE seo_score > 0;

-- 8. Word count analytics for articles (NEW FEATURE)
-- Run this statement:
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_articles_word_count_analytics 
ON articles(word_count DESC, created_at DESC) WHERE word_count IS NOT NULL;

-- 9. Tags array searching for articles (NEW FEATURE)
-- Run this statement:
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_articles_tags_search 
ON articles USING GIN(tags) WHERE tags IS NOT NULL AND array_length(tags, 1) > 0;

-- 10. Combined user status priority for article_previews (OPTIMIZATION)
-- Run this statement:
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_article_previews_user_status_priority_combined 
ON article_previews(user_id, status, priority, created_at DESC) WHERE priority IS NOT NULL;

-- 11. Combined customer workflow priority for articles (OPTIMIZATION)
-- Run this statement:
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_articles_customer_workflow_priority_combined 
ON articles(customer_id, workflow_stage, priority, created_at DESC) WHERE priority IS NOT NULL;

-- ============================================================================
-- VERIFICATION QUERIES
-- ============================================================================

-- Verify all new indexes were created
SELECT 'Verifying new pipeline indexes were created:' as status;

SELECT indexname, tablename, indexdef
FROM pg_indexes 
WHERE tablename IN ('article_previews', 'articles')
AND indexname LIKE '%priority%' 
   OR indexname LIKE '%ai_confidence%'
   OR indexname LIKE '%customer_tier%'
   OR indexname LIKE '%processing_time%'
   OR indexname LIKE '%seo_score%'
   OR indexname LIKE '%word_count%'
   OR indexname LIKE '%tags%'
   OR indexname LIKE '%combined%'
ORDER BY tablename, indexname;

-- Show total index count for comparison
SELECT 'Total index count by table:' as status;

SELECT 
    tablename,
    COUNT(*) as total_indexes,
    COUNT(CASE WHEN indexname LIKE '%priority%' OR indexname LIKE '%ai_confidence%' OR indexname LIKE '%customer_tier%' OR indexname LIKE '%processing_time%' OR indexname LIKE '%seo_score%' OR indexname LIKE '%word_count%' OR indexname LIKE '%tags%' OR indexname LIKE '%combined%' THEN 1 END) as pipeline_indexes
FROM pg_indexes 
WHERE tablename IN ('article_previews', 'articles')
GROUP BY tablename
ORDER BY tablename;

-- Test query performance (optional)
SELECT 'Testing query performance with new indexes:' as status;

-- Test priority filtering
EXPLAIN (ANALYZE, BUFFERS) 
SELECT COUNT(*) FROM article_previews 
WHERE priority = 'high' AND created_at > NOW() - INTERVAL '30 days';

-- Test AI confidence filtering
EXPLAIN (ANALYZE, BUFFERS) 
SELECT COUNT(*) FROM article_previews 
WHERE ai_confidence_score > 0.8 AND created_at > NOW() - INTERVAL '30 days';

-- Test customer tier filtering
EXPLAIN (ANALYZE, BUFFERS) 
SELECT COUNT(*) FROM articles 
WHERE customer_tier = 'premium' AND created_at > NOW() - INTERVAL '30 days';
