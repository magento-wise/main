-- Check the newly approved article
-- Run this in your Supabase SQL Editor

-- Find the newly approved article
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
WHERE suggested_title ILIKE '%Move over React Native%'
   OR video_title ILIKE '%Move over React Native%'
   OR summary ILIKE '%Move over React Native%'
ORDER BY created_at DESC
LIMIT 1;

-- Check if an article was created for this approval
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
  WHERE suggested_title ILIKE '%Move over React Native%'
     OR video_title ILIKE '%Move over React Native%'
     OR summary ILIKE '%Move over React Native%'
);

-- Check all recent approved articles
SELECT 
  'Recent Approved Articles' as check_type,
  id,
  suggested_title,
  video_title,
  status,
  approved_at,
  generation_article_id
FROM article_previews 
WHERE status = 'approved'
  AND approved_at > NOW() - INTERVAL '1 hour'
ORDER BY approved_at DESC;

-- Check all recent articles in the system
SELECT 
  'Recent Articles' as check_type,
  id,
  title,
  status,
  workflow_stage,
  created_at,
  queued_for_generation_at
FROM articles 
WHERE created_at > NOW() - INTERVAL '1 hour'
ORDER BY created_at DESC; 