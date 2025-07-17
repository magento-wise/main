-- Test the trigger with the approved article
UPDATE articles 
SET queued_for_generation_at = now()
WHERE id = '3370e15e-4973-4e18-bbc0-91854b850910';