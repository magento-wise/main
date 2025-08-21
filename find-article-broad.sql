-- Broader search to find the article
-- Run this in your Supabase SQL Editor

-- Search for any article with "YouTube" and "Business" in the title
SELECT 
  'Article Previews' as source,
  id,
  suggested_title,
  video_title,
  status,
  created_at,
  approved_at,
  generation_article_id,
  moved_to_generation_at
FROM article_previews 
WHERE suggested_title ILIKE '%YouTube%' 
   OR video_title ILIKE '%YouTube%'
   OR summary ILIKE '%YouTube%'
ORDER BY created_at DESC
LIMIT 10;

-- Search for any article with "Business" and "Grow" in the title
SELECT 
  'Article Previews - Business Focus' as source,
  id,
  suggested_title,
  video_title,
  status,
  created_at,
  approved_at,
  generation_article_id,
  moved_to_generation_at
FROM article_previews 
WHERE suggested_title ILIKE '%Business%' 
   OR video_title ILIKE '%Business%'
   OR summary ILIKE '%Business%'
ORDER BY created_at DESC
LIMIT 10;

-- Check recent approved articles
SELECT 
  'Recent Approved Articles' as source,
  id,
  suggested_title,
  video_title,
  status,
  created_at,
  approved_at
FROM article_previews 
WHERE status = 'approved'
  AND approved_at > NOW() - INTERVAL '24 hours'
ORDER BY approved_at DESC;

-- Check recent articles in any status
SELECT 
  'Recent Articles (All Status)' as source,
  id,
  suggested_title,
  video_title,
  status,
  created_at,
  approved_at
FROM article_previews 
WHERE created_at > NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC;

-- Check if there are any articles in the articles table
SELECT 
  'Articles Table' as source,
  id,
  title,
  status,
  workflow_stage,
  preview_id,
  queued_for_generation_at,
  full_article_generated_at,
  content IS NOT NULL as has_content
FROM articles 
WHERE created_at > NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC; 