-- Fix stuck articles that are in generating_full_article but should be awaiting final approval
UPDATE articles 
SET 
  workflow_stage = 'awaiting_final_approval',
  status = 'pending',
  updated_at = NOW()
WHERE workflow_stage = 'generating_full_article' 
  AND status = 'pending'
  AND (content IS NOT NULL AND content != '');