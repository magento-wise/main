-- Now trigger the generation for all articles stuck in queued_for_generation
UPDATE articles 
SET queued_for_generation_at = now()
WHERE workflow_stage = 'queued_for_generation' 
AND content IS NULL;