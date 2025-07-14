-- PHASE 1: CRITICAL DATABASE CLEANUP (Fixed SQL)
-- Remove massive duplicate articles contaminating the system

-- Clean duplicate articles with 'Generated Article' title using window functions
WITH duplicate_articles AS (
  SELECT id, 
         ROW_NUMBER() OVER (PARTITION BY video_id ORDER BY created_at ASC) as rn
  FROM articles 
  WHERE title = 'Generated Article' 
  AND customer_id = '93785ad9-e914-42ec-953e-e355fd4f2bf2'
  AND video_id IS NOT NULL
)
DELETE FROM articles 
WHERE id IN (
  SELECT id FROM duplicate_articles WHERE rn > 1
);

-- Clean other duplicate test/demo articles
DELETE FROM articles 
WHERE title IN ('Test Article', 'Sample Article', 'Demo Article', 'test', 'demo');

-- Remove duplicate previews keeping only the first one per video/customer
WITH duplicate_previews AS (
  SELECT id,
         ROW_NUMBER() OVER (PARTITION BY video_id, user_id ORDER BY created_at ASC) as rn
  FROM article_previews
)
DELETE FROM article_previews 
WHERE id IN (
  SELECT id FROM duplicate_previews WHERE rn > 1
);

-- PHASE 2: FIX STUCK ARTICLES PIPELINE
-- Clean up articles stuck in queued_for_generation that should progress
UPDATE articles 
SET workflow_stage = 'awaiting_final_approval',
    status = 'generated'
WHERE workflow_stage = 'queued_for_generation' 
AND content IS NOT NULL 
AND content != ''
AND LENGTH(TRIM(content)) > 100;

-- PHASE 3: REMOVE UNUSED TABLES
-- Tables with minimal or no usage - drop safely
DROP TABLE IF EXISTS published_posts CASCADE;
DROP TABLE IF EXISTS queue_metrics CASCADE;
DROP TABLE IF EXISTS client_monthly_usage CASCADE;