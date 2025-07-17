-- Manually trigger article generation for stuck articles by updating them
UPDATE articles 
SET workflow_stage = 'queued_for_generation', 
    queued_for_generation_at = now()
WHERE id = '3370e15e-4973-4e18-bbc0-91854b850910';