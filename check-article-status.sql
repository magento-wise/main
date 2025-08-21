-- Check the status of the specific article
-- Run this in your Supabase SQL Editor

-- First, let's find the article preview
SELECT 
  id,
  suggested_title,
  video_title,
  status,
  created_at,
  approved_at,
  generation_article_id,
  moved_to_generation_at
FROM article_previews 
WHERE suggested_title ILIKE '%YouTube Exposes EXACTLY How to Grow Your Business%' 
   OR video_title ILIKE '%YouTube Exposes EXACTLY How to Grow Your Business%'
   OR summary ILIKE '%YouTube Exposes EXACTLY How to Grow Your Business%';

-- If we find a preview, let's check the linked article
SELECT 
  a.id,
  a.title,
  a.status,
  a.workflow_stage,
  a.preview_id,
  a.queued_for_generation_at,
  a.full_article_generated_at,
  a.content IS NOT NULL as has_content,
  LENGTH(a.content) as content_length
FROM articles a
WHERE a.preview_id IN (
  SELECT id FROM article_previews 
  WHERE suggested_title ILIKE '%YouTube Exposes EXACTLY How to Grow Your Business%' 
     OR video_title ILIKE '%YouTube Exposes EXACTLY How to Grow Your Business%'
);

-- Check processing events for this article
SELECT 
  pe.id,
  pe.event_type,
  pe.progress_percentage,
  pe.created_at,
  pe.estimated_completion
FROM processing_events pe
WHERE pe.article_id IN (
  SELECT a.id FROM articles a
  WHERE a.preview_id IN (
    SELECT id FROM article_previews 
    WHERE suggested_title ILIKE '%YouTube Exposes EXACTLY How to Grow Your Business%' 
       OR video_title ILIKE '%YouTube Exposes EXACTLY How to Grow Your Business%'
  )
);

-- Check for any stuck articles in the system
SELECT 
  'Stuck Articles' as check_type,
  COUNT(*) as count
FROM articles 
WHERE workflow_stage = 'queued_for_generation' 
  AND status = 'generating'
  AND queued_for_generation_at < NOW() - INTERVAL '1 hour';

-- Check recent processing events
SELECT 
  'Recent Processing Events' as check_type,
  COUNT(*) as count
FROM processing_events 
WHERE created_at > NOW() - INTERVAL '1 hour'; 