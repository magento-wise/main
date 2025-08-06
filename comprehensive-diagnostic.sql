-- Comprehensive diagnostic to understand the current state
-- Run this in your Supabase SQL Editor

-- 1. Check recent article previews
SELECT 
  'Recent Article Previews' as check_type,
  COUNT(*) as total_previews,
  COUNT(*) FILTER (WHERE status = 'pending') as pending_count,
  COUNT(*) FILTER (WHERE status = 'approved') as approved_count,
  COUNT(*) FILTER (WHERE status = 'rejected') as rejected_count
FROM article_previews 
WHERE created_at > NOW() - INTERVAL '24 hours';

-- 2. Check recent articles
SELECT 
  'Recent Articles' as check_type,
  COUNT(*) as total_articles,
  COUNT(*) FILTER (WHERE status = 'generating') as generating_count,
  COUNT(*) FILTER (WHERE status = 'pending') as pending_count,
  COUNT(*) FILTER (WHERE workflow_stage = 'queued_for_generation') as queued_count
FROM articles 
WHERE created_at > NOW() - INTERVAL '24 hours';

-- 3. Check for approved previews without articles
SELECT 
  'Approved Previews Without Articles' as check_type,
  ap.id,
  ap.suggested_title,
  ap.approved_at,
  ap.generation_article_id
FROM article_previews ap
LEFT JOIN articles a ON ap.id = a.preview_id
WHERE ap.status = 'approved'
  AND ap.approved_at > NOW() - INTERVAL '24 hours'
  AND a.id IS NULL;

-- 4. Check for stuck articles
SELECT 
  'Stuck Articles' as check_type,
  id,
  title,
  status,
  workflow_stage,
  queued_for_generation_at,
  created_at
FROM articles 
WHERE workflow_stage = 'queued_for_generation' 
  AND status = 'generating'
  AND queued_for_generation_at < NOW() - INTERVAL '1 hour';

-- 5. Check processing events
SELECT 
  'Processing Events Summary' as check_type,
  COUNT(*) as total_events,
  COUNT(*) FILTER (WHERE created_at > NOW() - INTERVAL '24 hours') as recent_events
FROM processing_events;

-- 6. Check recent processing events by type
SELECT 
  'Recent Processing Events by Type' as check_type,
  event_type,
  COUNT(*) as count,
  MAX(created_at) as latest_event
FROM processing_events 
WHERE created_at > NOW() - INTERVAL '24 hours'
GROUP BY event_type
ORDER BY count DESC;

-- 7. Check for any articles with similar titles
SELECT 
  'Articles with YouTube/Business Keywords' as check_type,
  id,
  suggested_title,
  video_title,
  status,
  created_at,
  approved_at
FROM article_previews 
WHERE (suggested_title ILIKE '%YouTube%' OR video_title ILIKE '%YouTube%')
   OR (suggested_title ILIKE '%Business%' OR video_title ILIKE '%Business%')
   OR (suggested_title ILIKE '%Grow%' OR video_title ILIKE '%Grow%')
ORDER BY created_at DESC
LIMIT 10; 