-- Update article status and check progress
-- Run this in your Supabase SQL Editor

-- First, check the current status of your specific article
SELECT 
  'Current Article Status' as check_type,
  id,
  title,
  status,
  workflow_stage,
  queued_for_generation_at,
  full_article_generated_at,
  content IS NOT NULL as has_content,
  LENGTH(content) as content_length
FROM articles 
WHERE id = '1d08d9d6-47e7-45d8-823b-b2aebffa6e66';

-- Update the article to trigger generation
UPDATE articles 
SET 
  status = 'generating',
  workflow_stage = 'queued_for_generation',
  queued_for_generation_at = NOW()
WHERE id = '1d08d9d6-47e7-45d8-823b-b2aebffa6e66';

-- Check if the article was updated
SELECT 
  'Updated Article Status' as check_type,
  id,
  title,
  status,
  workflow_stage,
  queued_for_generation_at,
  full_article_generated_at,
  content IS NOT NULL as has_content
FROM articles 
WHERE id = '1d08d9d6-47e7-45d8-823b-b2aebffa6e66';

-- Check if there are any processing events for this article
SELECT 
  'Processing Events for Article' as check_type,
  id,
  article_id,
  event_type,
  progress_percentage,
  created_at
FROM processing_events 
WHERE article_id = '1d08d9d6-47e7-45d8-823b-b2aebffa6e66'
ORDER BY created_at DESC;

-- Check the preview status
SELECT 
  'Preview Status' as check_type,
  id,
  suggested_title,
  video_title,
  status,
  approved_at,
  generation_article_id,
  moved_to_generation_at
FROM article_previews 
WHERE id = '88b785c8-64a9-43dd-a092-138f52824eeb'; 