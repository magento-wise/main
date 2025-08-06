-- Simple fix for all stuck articles
-- Run this in Supabase SQL Editor

-- Step 1: Update all stuck articles
UPDATE articles 
SET 
  status = 'generating',
  workflow_stage = 'generating_content',
  updated_at = NOW()
WHERE status = 'generating' 
  AND workflow_stage = 'queued_for_generation'
  AND full_article_generated_at IS NULL;

-- Step 2: Create processing events
INSERT INTO processing_events (
  article_id,
  event_type,
  progress_percentage,
  created_at
)
SELECT 
  id as article_id,
  'sql_fix_trigger' as event_type,
  30 as progress_percentage,
  NOW() as created_at
FROM articles 
WHERE status = 'generating' 
  AND workflow_stage = 'generating_content'
  AND full_article_generated_at IS NULL
  AND id NOT IN (
    SELECT DISTINCT article_id 
    FROM processing_events 
    WHERE event_type = 'sql_fix_trigger'
  );

-- Step 3: Show results
SELECT 
  'Articles Fixed' as status,
  COUNT(*) as count
FROM articles 
WHERE status = 'generating' 
  AND workflow_stage = 'generating_content'
  AND updated_at >= NOW() - INTERVAL '5 minutes';

-- Step 4: Show specific fixed articles
SELECT 
  id,
  title,
  status,
  workflow_stage,
  'FIXED' as action
FROM articles 
WHERE status = 'generating' 
  AND workflow_stage = 'generating_content'
  AND updated_at >= NOW() - INTERVAL '5 minutes'
ORDER BY updated_at DESC; 