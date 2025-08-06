-- Final test to fix all articles
-- Run this in Supabase SQL Editor

-- Step 1: Show current state
SELECT 
  'Current State' as step,
  COUNT(*) as total_articles,
  COUNT(CASE WHEN status = 'generating' AND workflow_stage = 'queued_for_generation' THEN 1 END) as stuck_articles,
  COUNT(CASE WHEN status = 'generating' AND workflow_stage = 'generating_content' THEN 1 END) as generating_articles
FROM articles;

-- Step 2: Update all stuck articles
UPDATE articles 
SET 
  status = 'generating',
  workflow_stage = 'generating_content'
WHERE status = 'generating' 
  AND workflow_stage = 'queued_for_generation'
  AND full_article_generated_at IS NULL;

-- Step 3: Create processing events for all articles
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
  'final_test_trigger' as event_type,
  30 as progress_percentage,
  NOW() as created_at
FROM articles a
WHERE a.status = 'generating' 
  AND a.workflow_stage = 'generating_content'
  AND a.full_article_generated_at IS NULL
  AND a.id NOT IN (
    SELECT DISTINCT article_id 
    FROM processing_events 
    WHERE event_type = 'final_test_trigger'
  );

-- Step 4: Show results
SELECT 
  'Articles Updated' as step,
  COUNT(*) as count
FROM articles 
WHERE status = 'generating' 
  AND workflow_stage = 'generating_content';

SELECT 
  'Processing Events Created' as step,
  COUNT(*) as count
FROM processing_events 
WHERE event_type = 'final_test_trigger';

-- Step 5: Show specific articles that were fixed
SELECT 
  'Fixed Articles' as step,
  id,
  title,
  status,
  workflow_stage,
  created_at
FROM articles 
WHERE status = 'generating' 
  AND workflow_stage = 'generating_content'
ORDER BY created_at DESC
LIMIT 15;

-- Step 6: Check if any articles are still stuck
SELECT 
  'Still Stuck' as step,
  COUNT(*) as count
FROM articles 
WHERE status = 'generating' 
  AND workflow_stage = 'queued_for_generation'
  AND full_article_generated_at IS NULL; 