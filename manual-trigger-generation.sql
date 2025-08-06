-- Manually trigger article generation for approved previews
-- Run this in your Supabase SQL Editor

-- First, find approved previews without articles
SELECT 
  'Approved Previews Without Articles' as check_type,
  ap.id as preview_id,
  ap.suggested_title,
  ap.approved_at,
  ap.user_id
FROM article_previews ap
LEFT JOIN articles a ON ap.id = a.preview_id
WHERE ap.status = 'approved'
  AND ap.approved_at > NOW() - INTERVAL '24 hours'
  AND a.id IS NULL;

-- If you find any approved previews without articles, run this to create articles:
-- (Replace PREVIEW_ID_HERE with actual preview IDs from above)

-- Create articles for approved previews
INSERT INTO articles (
  user_id,
  preview_id,
  title,
  video_id,
  workflow_stage,
  status,
  queued_for_generation_at
)
SELECT 
  ap.user_id,
  ap.id,
  ap.suggested_title,
  ap.video_id,
  'queued_for_generation',
  'generating',
  NOW()
FROM article_previews ap
LEFT JOIN articles a ON ap.id = a.preview_id
WHERE ap.status = 'approved'
  AND ap.approved_at > NOW() - INTERVAL '24 hours'
  AND a.id IS NULL;

-- Create processing events for the new articles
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
  'manual_trigger',
  0,
  NOW()
FROM articles a
JOIN article_previews ap ON a.preview_id = ap.id
WHERE ap.status = 'approved'
  AND ap.approved_at > NOW() - INTERVAL '24 hours'
  AND a.workflow_stage = 'queued_for_generation'
  AND a.created_at > NOW() - INTERVAL '1 hour';

-- Update previews with article links
UPDATE article_previews 
SET generation_article_id = a.id,
    moved_to_generation_at = NOW()
FROM articles a
WHERE article_previews.id = a.preview_id
  AND article_previews.status = 'approved'
  AND a.created_at > NOW() - INTERVAL '1 hour';

-- Show the results
SELECT 
  'Manual Trigger Results' as check_type,
  COUNT(*) as articles_created,
  COUNT(*) FILTER (WHERE status = 'generating') as generating_count
FROM articles 
WHERE created_at > NOW() - INTERVAL '1 hour'; 