-- Fix all stuck articles at once
-- Run this in Supabase SQL Editor

-- Step 1: Show current stuck articles count
SELECT 
  'Current Stuck Articles' as status,
  COUNT(*) as count
FROM articles 
WHERE status = 'generating' 
  AND workflow_stage = 'queued_for_generation'
  AND full_article_generated_at IS NULL;

-- Step 2: Update all stuck articles to trigger generation
UPDATE articles 
SET 
  status = 'generating',
  workflow_stage = 'generating_content',
  updated_at = NOW()
WHERE status = 'generating' 
  AND workflow_stage = 'queued_for_generation'
  AND full_article_generated_at IS NULL;

-- Step 3: Create processing events for all stuck articles
INSERT INTO processing_events (
  article_id,
  event_type,
  progress_percentage,
  created_at
)
SELECT 
  id as article_id,
  'bulk_fix_trigger' as event_type,
  25 as progress_percentage,
  NOW() as created_at
FROM articles 
WHERE status = 'generating' 
  AND workflow_stage = 'generating_content'
  AND full_article_generated_at IS NULL
  AND id NOT IN (
    SELECT DISTINCT article_id 
    FROM processing_events 
    WHERE event_type = 'bulk_fix_trigger'
  );

-- Step 4: Show results
SELECT 
  'Articles Updated' as status,
  COUNT(*) as count
FROM articles 
WHERE status = 'generating' 
  AND workflow_stage = 'generating_content';

SELECT 
  'Processing Events Created' as status,
  COUNT(*) as count
FROM processing_events 
WHERE event_type = 'bulk_fix_trigger';

-- Step 5: Show specific articles that were fixed
SELECT 
  id,
  title,
  status,
  workflow_stage,
  created_at,
  queued_for_generation_at,
  'FIXED' as action
FROM articles 
WHERE status = 'generating' 
  AND workflow_stage = 'generating_content'
  AND updated_at >= NOW() - INTERVAL '5 minutes'
ORDER BY updated_at DESC; 