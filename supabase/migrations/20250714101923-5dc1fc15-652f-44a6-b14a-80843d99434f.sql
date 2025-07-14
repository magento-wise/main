-- Fix stuck articles workflow (without updated_at column)

-- Move articles stuck in "draft" that should be in approval stage
UPDATE articles 
SET workflow_stage = 'awaiting_final_approval'
WHERE workflow_stage = 'draft' 
  AND content IS NOT NULL 
  AND length(content) > 500;

-- Fix any articles with inconsistent status/stage combinations  
UPDATE articles 
SET workflow_stage = 'awaiting_final_approval'
WHERE content IS NOT NULL
  AND length(content) > 500
  AND workflow_stage NOT IN ('awaiting_final_approval', 'awaiting_banner_approval', 'ready_to_publish', 'published');

-- Verify the changes
SELECT 
  workflow_stage,
  COUNT(*) as count
FROM articles 
GROUP BY workflow_stage
ORDER BY workflow_stage;