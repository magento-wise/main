-- Manually create an article for the specific approved preview
-- Run this in your Supabase SQL Editor

-- First, check if an article already exists
SELECT 
  'Existing Article Check' as check_type,
  COUNT(*) as article_count
FROM articles 
WHERE preview_id = '88b785c8-64a9-43dd-a092-138f52824eeb';

-- If no article exists, create one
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
WHERE ap.id = '88b785c8-64a9-43dd-a092-138f52824eeb'
  AND ap.status = 'approved'
  AND NOT EXISTS (
    SELECT 1 FROM articles a WHERE a.preview_id = ap.id
  );

-- Create a processing event for the new article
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
WHERE a.preview_id = '88b785c8-64a9-43dd-a092-138f52824eeb'
  AND a.created_at > NOW() - INTERVAL '1 hour';

-- Update the preview with the article link
UPDATE article_previews 
SET generation_article_id = a.id,
    moved_to_generation_at = NOW()
FROM articles a
WHERE article_previews.id = '88b785c8-64a9-43dd-a092-138f52824eeb'
  AND a.preview_id = '88b785c8-64a9-43dd-a092-138f52824eeb'
  AND a.created_at > NOW() - INTERVAL '1 hour';

-- Show the results
SELECT 
  'Manual Creation Results' as check_type,
  a.id as article_id,
  a.title,
  a.status,
  a.workflow_stage,
  a.queued_for_generation_at,
  ap.generation_article_id,
  ap.moved_to_generation_at
FROM articles a
JOIN article_previews ap ON a.preview_id = ap.id
WHERE a.preview_id = '88b785c8-64a9-43dd-a092-138f52824eeb'
  AND a.created_at > NOW() - INTERVAL '1 hour'; 