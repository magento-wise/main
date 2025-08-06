-- Minimal fix using only basic columns
-- Run this in Supabase SQL Editor

-- Step 1: Check what columns exist
SELECT 
  'Columns in processing_events' as check_type,
  column_name,
  data_type
FROM information_schema.columns 
WHERE table_name = 'processing_events' 
  AND table_schema = 'public'
ORDER BY ordinal_position;

-- Step 2: Update articles
UPDATE articles 
SET 
  status = 'generating',
  workflow_stage = 'generating_content'
WHERE status = 'generating' 
  AND workflow_stage = 'queued_for_generation'
  AND full_article_generated_at IS NULL;

-- Step 3: Create minimal processing events
INSERT INTO processing_events (
  article_id,
  event_type,
  progress_percentage,
  created_at
)
SELECT 
  a.id as article_id,
  'minimal_fix' as event_type,
  30 as progress_percentage,
  NOW() as created_at
FROM articles a
WHERE a.status = 'generating' 
  AND a.workflow_stage = 'generating_content'
  AND a.full_article_generated_at IS NULL
  AND a.id NOT IN (
    SELECT DISTINCT article_id 
    FROM processing_events 
    WHERE event_type = 'minimal_fix'
  );

-- Step 4: Show results
SELECT 
  'Articles Fixed' as step,
  COUNT(*) as count
FROM articles 
WHERE status = 'generating' 
  AND workflow_stage = 'generating_content';

SELECT 
  'Events Created' as step,
  COUNT(*) as count
FROM processing_events 
WHERE event_type = 'minimal_fix'; 