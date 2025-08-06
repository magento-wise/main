-- Test fixing articles now that processing_events is standardized
-- Run this in Supabase SQL Editor

-- Step 1: Check current stuck articles
SELECT 
  'Stuck Articles' as check_type,
  COUNT(*) as count
FROM articles 
WHERE status = 'generating' 
  AND workflow_stage = 'queued_for_generation'
  AND full_article_generated_at IS NULL;

-- Step 2: Update articles to trigger generation
UPDATE articles 
SET 
  status = 'generating',
  workflow_stage = 'generating_content'
WHERE status = 'generating' 
  AND workflow_stage = 'queued_for_generation'
  AND full_article_generated_at IS NULL;

-- Step 3: Create processing events (this should work now)
INSERT INTO processing_events (
  article_id,
  user_id,
  event_type,
  progress_percentage,
  created_at
)
SELECT 
  a.id as article_id,
  a.user_id,
  'test_fix_trigger' as event_type,
  30 as progress_percentage,
  NOW() as created_at
FROM articles a
WHERE a.status = 'generating' 
  AND a.workflow_stage = 'generating_content'
  AND a.full_article_generated_at IS NULL
  AND a.id NOT IN (
    SELECT DISTINCT article_id 
    FROM processing_events 
    WHERE event_type = 'test_fix_trigger'
  );

-- Step 4: Show results
SELECT 
  'Articles Updated' as check_type,
  COUNT(*) as count
FROM articles 
WHERE status = 'generating' 
  AND workflow_stage = 'generating_content';

SELECT 
  'Processing Events Created' as check_type,
  COUNT(*) as count
FROM processing_events 
WHERE event_type = 'test_fix_trigger';

-- Step 5: Show specific articles that were fixed
SELECT 
  id,
  title,
  status,
  workflow_stage,
  'FIXED' as action
FROM articles 
WHERE status = 'generating' 
  AND workflow_stage = 'generating_content'
ORDER BY created_at DESC
LIMIT 10; 