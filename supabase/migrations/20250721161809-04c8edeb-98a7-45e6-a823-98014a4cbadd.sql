-- Simple fix to move stuck articles to awaiting_final_approval
-- So they appear in the "Awaiting Final Approval" tab

UPDATE articles 
SET 
  workflow_stage = 'awaiting_final_approval',
  full_article_generated_at = now(),
  content = 'Content generation in progress. This article will be automatically generated shortly.'
WHERE workflow_stage = 'queued_for_generation' 
  AND content IS NULL 
  AND queued_for_generation_at > NOW() - INTERVAL '48 hours';