-- Remove all articles from publishing-related stages to clear the pipeline
-- This will delete articles from Recently Published and Publishing Queue stages

-- First, let's see what workflow stages exist
SELECT 
    workflow_stage,
    COUNT(*) as article_count,
    status
FROM articles 
WHERE workflow_stage IN ('published', 'awaiting_publication', 'publishing', 'scheduled_for_publishing')
GROUP BY workflow_stage, status
ORDER BY workflow_stage;

-- Delete all articles from recently published stage
DELETE FROM articles 
WHERE workflow_stage = 'published';

-- Delete all articles from publishing queue stages
DELETE FROM articles 
WHERE workflow_stage IN ('awaiting_publication', 'publishing', 'scheduled_for_publishing');

-- Verify the cleanup
SELECT 
    'Pipeline cleanup completed' as action,
    workflow_stage,
    COUNT(*) as remaining_count
FROM articles 
GROUP BY workflow_stage
ORDER BY workflow_stage;