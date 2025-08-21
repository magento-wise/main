-- Fix article status to allow processing by queue worker
UPDATE articles 
SET status = 'pending'
WHERE id = 'f9b1e831-1124-44b4-9721-87b44e092809'
AND workflow_stage = 'queued_for_generation'
AND status = 'generating';

-- Verify the update
SELECT id, title, workflow_stage, status, content 
FROM articles 
WHERE id = 'f9b1e831-1124-44b4-9721-87b44e092809'; 