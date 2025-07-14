-- PHASE 1: CRITICAL DATABASE CLEANUP
-- Remove massive duplicate articles contaminating the system

-- Clean duplicate articles with 'Generated Article' title
DELETE FROM articles 
WHERE title = 'Generated Article' 
AND customer_id = '93785ad9-e914-42ec-953e-e355fd4f2bf2'
AND id NOT IN (
  SELECT MIN(id) FROM (
    SELECT id FROM articles 
    WHERE customer_id = '93785ad9-e914-42ec-953e-e355fd4f2bf2'
    AND video_id IS NOT NULL
    GROUP BY video_id
  ) subquery
);

-- Clean other duplicate test/demo articles
DELETE FROM articles 
WHERE title IN ('Test Article', 'Sample Article', 'Demo Article', 'test', 'demo');

-- Remove duplicate previews keeping only the first one per video/customer
DELETE FROM article_previews 
WHERE id NOT IN (
  SELECT MIN(id) FROM (
    SELECT id FROM article_previews 
    GROUP BY video_id, user_id
  ) subquery
);

-- PHASE 2: FIX STUCK ARTICLES PIPELINE
-- Move stuck articles from "awaiting_review" to proper flow (this status doesn't exist in workflow)
UPDATE articles 
SET workflow_stage = 'awaiting_final_approval',
    status = 'generated'
WHERE workflow_stage = 'awaiting_review' 
AND status = 'draft';

-- Clean up articles stuck in queued_for_generation that should progress
UPDATE articles 
SET workflow_stage = 'awaiting_final_approval',
    status = 'generated'
WHERE workflow_stage = 'queued_for_generation' 
AND content IS NOT NULL 
AND content != '';

-- PHASE 3: REMOVE UNUSED TABLES
-- Tables with minimal or no usage - drop safely
DROP TABLE IF EXISTS published_posts CASCADE;
DROP TABLE IF EXISTS queue_metrics CASCADE;
DROP TABLE IF EXISTS client_monthly_usage CASCADE;

-- PHASE 4: CLEAN MOCK DATA CONTAMINATION
-- Remove test/mock data from production
DELETE FROM articles 
WHERE (title ILIKE '%test%' 
   OR title ILIKE '%demo%' 
   OR title ILIKE '%sample%'
   OR content ILIKE '%lorem ipsum%')
AND created_at > '2024-01-01';

DELETE FROM article_previews 
WHERE (suggested_title ILIKE '%test%' 
   OR suggested_title ILIKE '%demo%' 
   OR suggested_title ILIKE '%sample%')
AND created_at > '2024-01-01';

-- PHASE 5: DATABASE OPTIMIZATION
-- Rebuild indexes after cleanup
REINDEX TABLE articles;
REINDEX TABLE article_previews;
REINDEX TABLE customers;

-- Update table statistics
ANALYZE articles;
ANALYZE article_previews;
ANALYZE customers;