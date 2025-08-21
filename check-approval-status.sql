-- Check if the approval process is working correctly
-- Run this in your Supabase SQL Editor

-- Check recent approval attempts
SELECT 
  'Recent Approval Activity' as check_type,
  COUNT(*) as total_attempts,
  COUNT(*) FILTER (WHERE status = 'approved') as approved_count,
  COUNT(*) FILTER (WHERE status = 'pending') as pending_count,
  COUNT(*) FILTER (WHERE status = 'rejected') as rejected_count
FROM article_previews 
WHERE created_at > NOW() - INTERVAL '24 hours';

-- Check if articles are being created from approved previews
SELECT 
  'Articles Created from Approved Previews' as check_type,
  COUNT(*) as total_articles,
  COUNT(*) FILTER (WHERE a.status = 'generating') as generating_count,
  COUNT(*) FILTER (WHERE a.status = 'pending') as pending_count,
  COUNT(*) FILTER (WHERE a.workflow_stage = 'queued_for_generation') as queued_count
FROM articles a
JOIN article_previews ap ON a.preview_id = ap.id
WHERE ap.status = 'approved'
  AND ap.approved_at > NOW() - INTERVAL '24 hours';

-- Check for any previews that were approved but don't have articles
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

-- Check the approval function status
SELECT 
  'Database Function Status' as check_type,
  routine_name,
  routine_type,
  data_type
FROM information_schema.routines 
WHERE routine_name LIKE '%approve%'
  AND routine_schema = 'public';

-- Check recent processing events
SELECT 
  'Recent Processing Events' as check_type,
  event_type,
  COUNT(*) as count,
  MAX(created_at) as latest_event
FROM processing_events 
WHERE created_at > NOW() - INTERVAL '24 hours'
GROUP BY event_type
ORDER BY count DESC; 