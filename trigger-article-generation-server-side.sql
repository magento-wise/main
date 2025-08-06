-- Trigger article generation from server side
-- Run this in your Supabase SQL Editor

-- First, let's check all stuck articles
SELECT 
  'All Stuck Articles' as check_type,
  id,
  title,
  status,
  workflow_stage,
  queued_for_generation_at,
  created_at
FROM articles 
WHERE status = 'generating'
  AND workflow_stage = 'queued_for_generation'
ORDER BY queued_for_generation_at ASC;

-- Update all stuck articles to trigger generation
UPDATE articles 
SET 
  status = 'generating',
  workflow_stage = 'queued_for_generation',
  queued_for_generation_at = NOW()
WHERE status = 'generating'
  AND workflow_stage = 'queued_for_generation';

-- Create processing events for all stuck articles
INSERT INTO processing_events (
  article_id,
  customer_id,
  event_type,
  progress_percentage,
  created_at
)
SELECT 
  a.id,
  c.id as customer_id,
  'server_trigger',
  0,
  NOW()
FROM articles a
LEFT JOIN customers c ON a.user_id = c.user_id
WHERE a.status = 'generating'
  AND a.workflow_stage = 'queued_for_generation'
  AND c.id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM processing_events pe 
    WHERE pe.article_id = a.id
      AND pe.event_type = 'server_trigger'
      AND pe.created_at > NOW() - INTERVAL '1 hour'
  );

-- Show the results
SELECT 
  'Server Trigger Results' as check_type,
  COUNT(*) as articles_updated,
  COUNT(*) FILTER (WHERE status = 'generating') as generating_count,
  COUNT(*) FILTER (WHERE workflow_stage = 'queued_for_generation') as queued_count
FROM articles 
WHERE status = 'generating'
  AND workflow_stage = 'queued_for_generation';

-- Show new processing events
SELECT 
  'New Processing Events' as check_type,
  COUNT(*) as new_events,
  COUNT(*) FILTER (WHERE event_type = 'server_trigger') as server_trigger_events
FROM processing_events 
WHERE created_at > NOW() - INTERVAL '1 hour';

-- Check if there are any articles that need manual processing
SELECT 
  'Articles Needing Manual Processing' as check_type,
  a.id,
  a.title,
  a.status,
  a.workflow_stage,
  a.queued_for_generation_at,
  ap.suggested_title,
  ap.video_title
FROM articles a
LEFT JOIN article_previews ap ON a.preview_id = ap.id
WHERE a.status = 'generating'
  AND a.workflow_stage = 'queued_for_generation'
  AND a.queued_for_generation_at > NOW() - INTERVAL '1 hour'
ORDER BY a.queued_for_generation_at DESC; 