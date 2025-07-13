-- Reset articles that are stuck in generating status
UPDATE articles 
SET status = 'queued', 
    workflow_stage = 'queued_for_generation' 
WHERE status = 'generating' 
AND content IS NULL;