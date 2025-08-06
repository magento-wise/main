-- Fix articles using user_id (after migration)
-- Run this in Supabase SQL Editor

-- Step 1: Update all stuck articles
UPDATE articles 
SET 
  status = 'generating',
  workflow_stage = 'generating_content'
WHERE status = 'generating' 
  AND workflow_stage = 'queued_for_generation'
  AND full_article_generated_at IS NULL;

-- Step 2: Create processing events using user_id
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
  'user_id_fix' as event_type,
  30 as progress_percentage,
  NOW() as created_at
FROM articles a
WHERE a.status = 'generating' 
  AND a.workflow_stage = 'generating_content'
  AND a.full_article_generated_at IS NULL
  AND a.id NOT IN (
    SELECT DISTINCT article_id 
    FROM processing_events 
    WHERE event_type = 'user_id_fix'
  );

-- Step 3: Show results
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
WHERE event_type = 'user_id_fix';

-- Step 4: Show fixed articles
SELECT 
  'Fixed Articles' as step,
  id,
  title,
  status,
  workflow_stage
FROM articles 
WHERE status = 'generating' 
  AND workflow_stage = 'generating_content'
ORDER BY created_at DESC
LIMIT 10; 