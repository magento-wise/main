-- Check and trigger both articles
-- Run this in your Supabase SQL Editor

-- First, find the newly approved article
SELECT 
  'Newly Approved Article' as check_type,
  id,
  suggested_title,
  video_title,
  status,
  created_at,
  approved_at,
  generation_article_id,
  moved_to_generation_at
FROM article_previews 
WHERE suggested_title ILIKE '%Give me 12 minutes%'
   OR video_title ILIKE '%Give me 12 minutes%'
   OR summary ILIKE '%Give me 12 minutes%'
ORDER BY created_at DESC
LIMIT 1;

-- Check if an article was created for the new approval
SELECT 
  'Article for New Approval' as check_type,
  id,
  title,
  status,
  workflow_stage,
  preview_id,
  queued_for_generation_at,
  full_article_generated_at,
  content IS NOT NULL as has_content
FROM articles 
WHERE preview_id IN (
  SELECT id FROM article_previews 
  WHERE suggested_title ILIKE '%Give me 12 minutes%'
     OR video_title ILIKE '%Give me 12 minutes%'
     OR summary ILIKE '%Give me 12 minutes%'
);

-- Check the previous stuck article
SELECT 
  'Previous Stuck Article' as check_type,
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

-- Update both articles to trigger generation
UPDATE articles 
SET 
  status = 'generating',
  workflow_stage = 'queued_for_generation',
  queued_for_generation_at = NOW()
WHERE id = '1d08d9d6-47e7-45d8-823b-b2aebffa6e66'
   OR preview_id IN (
     SELECT id FROM article_previews 
     WHERE suggested_title ILIKE '%Give me 12 minutes%'
        OR video_title ILIKE '%Give me 12 minutes%'
        OR summary ILIKE '%Give me 12 minutes%'
   );

-- Show updated status for both articles
SELECT 
  'Updated Articles Status' as check_type,
  id,
  title,
  status,
  workflow_stage,
  queued_for_generation_at,
  full_article_generated_at,
  content IS NOT NULL as has_content
FROM articles 
WHERE id = '1d08d9d6-47e7-45d8-823b-b2aebffa6e66'
   OR preview_id IN (
     SELECT id FROM article_previews 
     WHERE suggested_title ILIKE '%Give me 12 minutes%'
        OR video_title ILIKE '%Give me 12 minutes%'
        OR summary ILIKE '%Give me 12 minutes%'
   ); 