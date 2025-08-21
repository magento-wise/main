-- Comprehensive fix for the article generation system
-- Run this in your Supabase SQL Editor

-- 1. Check the current state of stuck articles
SELECT 
  'Current Stuck Articles' as check_type,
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

-- 2. Check if there are any processing events for these articles
SELECT 
  'Processing Events for Stuck Articles' as check_type,
  pe.article_id,
  pe.event_type,
  pe.progress_percentage,
  pe.created_at,
  a.title
FROM processing_events pe
JOIN articles a ON pe.article_id = a.id
WHERE a.status = 'generating'
  AND a.workflow_stage = 'queued_for_generation'
ORDER BY pe.created_at DESC;

-- 3. Create processing events for all stuck articles that don't have them
INSERT INTO processing_events (
  article_id,
  user_id,
  event_type,
  progress_percentage,
  created_at
)
SELECT 
  a.id,
  a.user_id,
  'system_restart',
  0,
  NOW()
FROM articles a
WHERE a.status = 'generating'
  AND a.workflow_stage = 'queued_for_generation'
  AND NOT EXISTS (
    SELECT 1 FROM processing_events pe 
    WHERE pe.article_id = a.id
      AND pe.event_type = 'system_restart'
      AND pe.created_at > NOW() - INTERVAL '1 hour'
  );

-- 4. Update all stuck articles to ensure they're in the right state
UPDATE articles 
SET 
  status = 'generating',
  workflow_stage = 'queued_for_generation',
  queued_for_generation_at = NOW()
WHERE status = 'generating'
  AND workflow_stage = 'queued_for_generation';

-- 5. Show the results
SELECT 
  'System Restart Results' as check_type,
  COUNT(*) as articles_updated,
  COUNT(*) FILTER (WHERE status = 'generating') as generating_count,
  COUNT(*) FILTER (WHERE workflow_stage = 'queued_for_generation') as queued_count
FROM articles 
WHERE status = 'generating'
  AND workflow_stage = 'queued_for_generation';

-- 6. Show new processing events
SELECT 
  'New Processing Events' as check_type,
  COUNT(*) as new_events,
  COUNT(*) FILTER (WHERE event_type = 'system_restart') as restart_events
FROM processing_events 
WHERE created_at > NOW() - INTERVAL '1 hour';

-- 7. Check if the Edge Functions are working
-- This will help us understand if the issue is with the database or the Edge Functions
SELECT 
  'Edge Function Status Check' as check_type,
  'Run the test-function-call.js script in browser console to test Edge Functions' as instruction; 