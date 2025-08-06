-- Check the specific article that was approved
-- Run this in your Supabase SQL Editor

-- Check the specific preview
SELECT 
  'Specific Preview' as check_type,
  id,
  suggested_title,
  video_title,
  status,
  created_at,
  approved_at,
  generation_article_id,
  moved_to_generation_at,
  user_id
FROM article_previews 
WHERE id = '88b785c8-64a9-43dd-a092-138f52824eeb';

-- Check if there's an article created for this preview
SELECT 
  'Article for Preview' as check_type,
  id,
  title,
  status,
  workflow_stage,
  preview_id,
  queued_for_generation_at,
  full_article_generated_at,
  content IS NOT NULL as has_content,
  LENGTH(content) as content_length
FROM articles 
WHERE preview_id = '88b785c8-64a9-43dd-a092-138f52824eeb';

-- Check processing events for this article
SELECT 
  'Processing Events for Article' as check_type,
  pe.id,
  pe.event_type,
  pe.progress_percentage,
  pe.created_at,
  pe.estimated_completion
FROM processing_events pe
WHERE pe.article_id IN (
  SELECT id FROM articles 
  WHERE preview_id = '88b785c8-64a9-43dd-a092-138f52824eeb'
);

-- Check if there are any articles in the system for this user
SELECT 
  'All Articles for User' as check_type,
  a.id,
  a.title,
  a.status,
  a.workflow_stage,
  a.created_at,
  a.queued_for_generation_at
FROM articles a
JOIN article_previews ap ON a.preview_id = ap.id
WHERE ap.user_id = (
  SELECT user_id FROM article_previews 
  WHERE id = '88b785c8-64a9-43dd-a092-138f52824eeb'
)
ORDER BY a.created_at DESC; 