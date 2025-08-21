-- Check articles in generation queue
-- Run this in your Supabase SQL Editor

-- 1. Count articles by workflow stage
SELECT 
  workflow_stage,
  status,
  COUNT(*) as count
FROM articles 
WHERE workflow_stage IN ('queued_for_generation', 'generating_content')
GROUP BY workflow_stage, status
ORDER BY workflow_stage, status;

-- 2. List all queued articles with details
SELECT 
  id,
  title,
  workflow_stage,
  status,
  created_at,
  queued_for_generation_at,
  user_id,
  EXTRACT(EPOCH FROM (NOW() - created_at))/3600 as hours_old
FROM articles 
WHERE workflow_stage = 'queued_for_generation'
ORDER BY created_at DESC
LIMIT 20;

-- 3. Check recent processing events
SELECT 
  article_id,
  event_type,
  progress_percentage,
  created_at,
  error_message
FROM processing_events 
WHERE created_at > NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC
LIMIT 20;

-- 4. Check approved previews waiting for generation
SELECT 
  ap.id as preview_id,
  ap.suggested_title,
  ap.status as preview_status,
  ap.approved_at,
  ap.generation_article_id,
  a.workflow_stage as article_stage,
  a.status as article_status
FROM article_previews ap
LEFT JOIN articles a ON ap.generation_article_id = a.id
WHERE ap.status = 'approved'
ORDER BY ap.approved_at DESC
LIMIT 10;