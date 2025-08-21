-- Check processing events for the specific article
-- Run this in your Supabase SQL Editor

-- Check processing events for the specific article
SELECT 
  'Processing Events for Article' as check_type,
  pe.id,
  pe.event_type,
  pe.progress_percentage,
  pe.created_at,
  pe.estimated_completion,
  pe.article_id
FROM processing_events pe
WHERE pe.article_id = '1d08d9d6-47e7-45d8-823b-b2aebffa6e66'
ORDER BY pe.created_at DESC;

-- Check the article details
SELECT 
  'Article Details' as check_type,
  id,
  title,
  status,
  workflow_stage,
  preview_id,
  queued_for_generation_at,
  full_article_generated_at,
  content IS NOT NULL as has_content,
  LENGTH(content) as content_length,
  user_id
FROM articles 
WHERE id = '1d08d9d6-47e7-45d8-823b-b2aebffa6e66';

-- Check the preview details
SELECT 
  'Preview Details' as check_type,
  id,
  suggested_title,
  video_title,
  status,
  approved_at,
  generation_article_id,
  moved_to_generation_at,
  user_id
FROM article_previews 
WHERE id = '88b785c8-64a9-43dd-a092-138f52824eeb';

-- Check for any stuck articles in the system
SELECT 
  'Stuck Articles Summary' as check_type,
  COUNT(*) as total_stuck,
  COUNT(*) FILTER (WHERE queued_for_generation_at < NOW() - INTERVAL '1 hour') as stuck_over_1_hour,
  COUNT(*) FILTER (WHERE queued_for_generation_at < NOW() - INTERVAL '24 hours') as stuck_over_24_hours
FROM articles 
WHERE status = 'generating'
  AND workflow_stage = 'queued_for_generation';

-- Check recent processing events in the system
SELECT 
  'Recent Processing Events' as check_type,
  event_type,
  COUNT(*) as count,
  MAX(created_at) as latest_event
FROM processing_events 
WHERE created_at > NOW() - INTERVAL '24 hours'
GROUP BY event_type
ORDER BY count DESC; 