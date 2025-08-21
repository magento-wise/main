-- Remove all articles stuck in generating_full_article stage
-- This will delete the 51 articles that are stuck in processing

DELETE FROM articles 
WHERE workflow_stage = 'generating_full_article' 
AND status = 'pending';

-- Verify the deletion
SELECT 
    'Articles removed from processing stage' as action,
    COUNT(*) as remaining_in_processing
FROM articles 
WHERE workflow_stage = 'generating_full_article';