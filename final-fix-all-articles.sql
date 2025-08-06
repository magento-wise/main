-- Final fix for all stuck articles (NO updated_at references)
-- Run this in Supabase SQL Editor

-- Step 1: Show current stuck articles
SELECT 
  'Current Stuck Articles' as status,
  COUNT(*) as count
FROM articles 
WHERE status = 'generating' 
  AND workflow_stage = 'queued_for_generation'
  AND full_article_generated_at IS NULL;

-- Step 2: Update all stuck articles
UPDATE articles 
SET 
  status = 'generating',
  workflow_stage = 'generating_content'
WHERE status = 'generating' 
  AND workflow_stage = 'queued_for_generation'
  AND full_article_generated_at IS NULL;

-- Step 3: Create processing events with customer_id
INSERT INTO processing_events (
  article_id,
  customer_id,
  event_type,
  progress_percentage,
  created_at
)
SELECT 
  a.id as article_id,
  c.id as customer_id,
  'final_fix_trigger' as event_type,
  30 as progress_percentage,
  NOW() as created_at
FROM articles a
JOIN customers c ON a.user_id = c.user_id
WHERE a.status = 'generating' 
  AND a.workflow_stage = 'generating_content'
  AND a.full_article_generated_at IS NULL
  AND a.id NOT IN (
    SELECT DISTINCT article_id 
    FROM processing_events 
    WHERE event_type = 'final_fix_trigger'
  );

-- Step 4: Show results
SELECT 
  'Articles Fixed' as status,
  COUNT(*) as count
FROM articles 
WHERE status = 'generating' 
  AND workflow_stage = 'generating_content';

SELECT 
  'Processing Events Created' as status,
  COUNT(*) as count
FROM processing_events 
WHERE event_type = 'final_fix_trigger';

-- Step 5: Show fixed articles
SELECT 
  id,
  title,
  status,
  workflow_stage,
  'FIXED' as action
FROM articles 
WHERE status = 'generating' 
  AND workflow_stage = 'generating_content'
ORDER BY created_at DESC; 