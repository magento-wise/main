-- PHASE 2: FIX STUCK ARTICLES WORKFLOW

-- 1. Check current distribution of workflow stages
SELECT 
  workflow_stage,
  status,
  COUNT(*) as count,
  MIN(created_at) as oldest,
  MAX(created_at) as newest
FROM articles 
GROUP BY workflow_stage, status
ORDER BY count DESC;

-- 2. Move articles stuck in "draft" that should be in approval stage
UPDATE articles 
SET 
  workflow_stage = 'awaiting_final_approval',
  updated_at = NOW()
WHERE workflow_stage = 'draft' 
  AND status = 'generated' 
  AND content IS NOT NULL 
  AND length(content) > 500;

-- 3. Fix any articles with inconsistent status/stage combinations
UPDATE articles 
SET workflow_stage = 'awaiting_final_approval'
WHERE status = 'generated' 
  AND content IS NOT NULL
  AND workflow_stage NOT IN ('awaiting_final_approval', 'awaiting_banner_generation', 'awaiting_banner_approval', 'ready_to_publish', 'published');

-- 4. Verify the changes
SELECT 
  workflow_stage,
  status,
  COUNT(*) as count
FROM articles 
GROUP BY workflow_stage, status
ORDER BY workflow_stage, status;