-- PHASE 3: CONTINUE CLEANUP OPERATIONS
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

-- PHASE 4: FIX STUCK ARTICLES PIPELINE
-- Clean up articles stuck in queued_for_generation that should progress
UPDATE articles 
SET workflow_stage = 'awaiting_final_approval',
    status = 'generated'
WHERE workflow_stage = 'queued_for_generation' 
AND content IS NOT NULL 
AND content != ''
AND LENGTH(TRIM(content)) > 100;

-- PHASE 5: REMOVE UNUSED TABLES
-- Tables with minimal or no usage - drop safely
DROP TABLE IF EXISTS published_posts CASCADE;
DROP TABLE IF EXISTS queue_metrics CASCADE;
DROP TABLE IF EXISTS client_monthly_usage CASCADE;

-- PHASE 6: CLEAN MOCK DATA CONTAMINATION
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

-- PHASE 7: DATABASE OPTIMIZATION
-- Update table statistics
ANALYZE articles;
ANALYZE article_previews;
ANALYZE customers;