-- Fix stuck articles and move them to the correct workflow stage
-- This will move articles from generating_content and queued_for_generation to awaiting_final_approval

-- 1. First, let's see what we're working with
SELECT 
  workflow_stage,
  status,
  COUNT(*) as count
FROM articles 
GROUP BY workflow_stage, status
ORDER BY workflow_stage, status;

-- 2. Move articles from generating_content to awaiting_final_approval
UPDATE articles 
SET workflow_stage = 'awaiting_final_approval',
    status = 'pending'
WHERE workflow_stage = 'generating_content' 
  AND status = 'generating';

-- 3. Move articles from queued_for_generation to awaiting_final_approval (if they have content)
UPDATE articles 
SET workflow_stage = 'awaiting_final_approval',
    status = 'pending'
WHERE workflow_stage = 'queued_for_generation' 
  AND (status = 'draft' OR status = 'pending')
  AND content IS NOT NULL 
  AND content != '';

-- 4. Check the results
SELECT 
  workflow_stage,
  status,
  COUNT(*) as count
FROM articles 
GROUP BY workflow_stage, status
ORDER BY workflow_stage, status;

-- 5. Show the articles that are now in awaiting_final_approval
SELECT 
  id,
  title,
  workflow_stage,
  status,
  LENGTH(content) as content_length,
  created_at
FROM articles 
WHERE workflow_stage = 'awaiting_final_approval'
ORDER BY created_at DESC
LIMIT 10;
