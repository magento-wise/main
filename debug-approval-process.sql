-- Debug the approval process to see what's happening

-- 1. Check if the function exists
SELECT 
  routine_name, 
  routine_type,
  data_type
FROM information_schema.routines 
WHERE routine_name = 'approve_preview_standalone';

-- 2. Check recent previews and their status
SELECT 
  id,
  suggested_title,
  status,
  approved_at,
  generation_article_id,
  created_at
FROM article_previews 
WHERE status IN ('pending', 'approved', 'rejected')
ORDER BY created_at DESC
LIMIT 10;

-- 3. Check if any articles were created recently
SELECT 
  id,
  title,
  workflow_stage,
  status,
  content,
  created_at
FROM articles 
WHERE workflow_stage = 'awaiting_final_approval'
  AND created_at > NOW() - INTERVAL '1 hour'
ORDER BY created_at DESC;

-- 4. Check if there are any articles in other stages
SELECT 
  workflow_stage,
  status,
  COUNT(*) as count
FROM articles 
GROUP BY workflow_stage, status
ORDER BY workflow_stage, status;

-- 5. Check if the Edge Function is being called (look for recent logs)
-- This will show if the net.http_post is working
SELECT 
  name,
  last_run,
  next_run,
  active
FROM cron.job 
WHERE command LIKE '%unified-article-generation%'
   OR command LIKE '%approve_preview_standalone%';
