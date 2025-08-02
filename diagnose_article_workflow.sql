-- Diagnostic script to check article workflow state
-- Run this to see what's happening with articles in the pipeline

-- 1. Check all articles and their current states
SELECT 
  id,
  title,
  workflow_stage,
  status,
  content IS NOT NULL as has_content,
  LENGTH(content) as content_length,
  created_at,
  full_article_generated_at,
  final_approval_at,
  preview_id
FROM articles 
ORDER BY created_at DESC 
LIMIT 20;

-- 2. Check articles that should be in awaiting_final_approval but aren't
SELECT 
  id,
  title,
  workflow_stage,
  status,
  content IS NOT NULL as has_content,
  LENGTH(content) as content_length,
  created_at,
  preview_id
FROM articles 
WHERE content IS NOT NULL 
  AND LENGTH(content) > 100
  AND workflow_stage != 'awaiting_final_approval'
  AND status != 'published'
ORDER BY created_at DESC;

-- 3. Check articles stuck in generating_full_article
SELECT 
  id,
  title,
  workflow_stage,
  status,
  content IS NOT NULL as has_content,
  LENGTH(content) as content_length,
  created_at,
  preview_id
FROM articles 
WHERE workflow_stage = 'generating_full_article'
ORDER BY created_at DESC;

-- 4. Check articles in queued_for_generation
SELECT 
  id,
  title,
  workflow_stage,
  status,
  content IS NOT NULL as has_content,
  LENGTH(content) as content_length,
  created_at,
  preview_id
FROM articles 
WHERE workflow_stage = 'queued_for_generation'
ORDER BY created_at DESC;

-- 5. Check approved previews that should have articles
SELECT 
  ap.id as preview_id,
  ap.suggested_title,
  ap.status as preview_status,
  ap.approved_at,
  ap.generation_article_id,
  a.id as article_id,
  a.workflow_stage,
  a.status as article_status,
  a.content IS NOT NULL as has_content
FROM article_previews ap
LEFT JOIN articles a ON ap.generation_article_id = a.id
WHERE ap.status = 'approved'
ORDER BY ap.approved_at DESC;

-- 6. Check if the workflow trigger is working
SELECT 
  trigger_name,
  event_manipulation,
  action_statement
FROM information_schema.triggers 
WHERE event_object_table = 'articles';

-- 7. Check recent notifications to see if workflow events are firing
SELECT 
  type,
  title,
  message,
  created_at,
  data
FROM notifications 
WHERE type IN ('final_approval', 'banner_generation', 'article_generation')
ORDER BY created_at DESC 
LIMIT 10; 