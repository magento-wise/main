-- Remove remaining publishing queue articles and clean up completely

-- Delete processing events for remaining publishing queue articles
DELETE FROM processing_events 
WHERE article_id IN (
    SELECT id FROM articles 
    WHERE workflow_stage = 'queued_for_publishing'
);

-- Delete article banners for remaining publishing queue articles
DELETE FROM article_banners 
WHERE article_id IN (
    SELECT id FROM articles 
    WHERE workflow_stage = 'queued_for_publishing'
);

-- Update article_previews to remove references
UPDATE article_previews 
SET generation_article_id = NULL 
WHERE generation_article_id IN (
    SELECT id FROM articles 
    WHERE workflow_stage = 'queued_for_publishing'
);

-- Delete the remaining publishing queue articles
DELETE FROM articles 
WHERE workflow_stage = 'queued_for_publishing';

-- Show final clean pipeline state
SELECT 
    'Final pipeline state:' as status,
    workflow_stage,
    COUNT(*) as article_count
FROM articles 
GROUP BY workflow_stage
ORDER BY workflow_stage;