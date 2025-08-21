-- Fix status of all articles that are stuck in 'generating' status
-- but should be 'pending' for queue processing

-- Update all articles that are queued for generation but have wrong status
UPDATE articles 
SET status = 'pending'
WHERE workflow_stage = 'queued_for_generation'
AND status = 'generating';

-- Note: 'queued' is not a valid enum value, so we don't need to update it
-- The valid enum values are: 'draft', 'pending', 'approved', 'rejected', 'generating', 'completed', 'published', 'failed'

-- Show all articles that are now in the queue
SELECT 
  id, 
  title, 
  workflow_stage, 
  status, 
  created_at,
  CASE 
    WHEN content IS NULL THEN 'No content'
    ELSE 'Has content'
  END as content_status
FROM articles 
WHERE workflow_stage = 'queued_for_generation'
ORDER BY created_at ASC;

-- Count articles by status
SELECT 
  status,
  COUNT(*) as count
FROM articles 
WHERE workflow_stage = 'queued_for_generation'
GROUP BY status; 