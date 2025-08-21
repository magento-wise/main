-- Check current status of articles after queue processing
SELECT 
    workflow_stage,
    status,
    COUNT(*) as count
FROM articles 
WHERE created_at > NOW() - INTERVAL '1 day'
GROUP BY workflow_stage, status
ORDER BY workflow_stage, status; 