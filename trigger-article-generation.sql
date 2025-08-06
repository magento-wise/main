-- Manually trigger article generation for the stuck article
-- Run this in your Supabase SQL Editor

-- First, let's find the article and update its status
UPDATE articles 
SET 
  workflow_stage = 'queued_for_generation',
  status = 'generating',
  queued_for_generation_at = NOW()
WHERE preview_id IN (
  SELECT id FROM article_previews 
  WHERE suggested_title ILIKE '%YouTube Exposes EXACTLY How to Grow Your Business%' 
     OR video_title ILIKE '%YouTube Exposes EXACTLY How to Grow Your Business%'
);

-- Create a processing event to track this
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
WHERE a.preview_id IN (
  SELECT id FROM article_previews 
  WHERE suggested_title ILIKE '%YouTube Exposes EXACTLY How to Grow Your Business%' 
     OR video_title ILIKE '%YouTube Exposes EXACTLY How to Grow Your Business%'
)
AND a.workflow_stage = 'queued_for_generation';

-- Show the updated status
SELECT 
  'Article Status After Update' as check_type,
  a.id,
  a.title,
  a.status,
  a.workflow_stage,
  a.queued_for_generation_at,
  a.preview_id
FROM articles a
WHERE a.preview_id IN (
  SELECT id FROM article_previews 
  WHERE suggested_title ILIKE '%YouTube Exposes EXACTLY How to Grow Your Business%' 
     OR video_title ILIKE '%YouTube Exposes EXACTLY How to Grow Your Business%'
); 