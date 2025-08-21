-- Cleanup Stuck Content Queue Items
-- This script will clean up completed items that have been stuck in the queue

-- 1. First, let's see what's in the content queue
SELECT 
    'CONTENT QUEUE INVENTORY' as analysis_type,
    id,
    status,
    created_at,
    updated_at,
    ROUND(EXTRACT(EPOCH FROM (NOW() - created_at))/3600, 2) as hours_in_queue,
    client_id,
    content_type
FROM content_queue 
ORDER BY created_at ASC;

-- 2. Clean up completed items that are older than 24 hours
DELETE FROM content_queue 
WHERE status = 'completed' 
AND created_at < NOW() - INTERVAL '24 hours';

-- 3. Clean up any items that have been in queue for more than 7 days
DELETE FROM content_queue 
WHERE created_at < NOW() - INTERVAL '7 days'
AND status NOT IN ('processing', 'pending');

-- 4. Reset any stuck processing items to pending
UPDATE content_queue 
SET status = 'pending', 
    updated_at = NOW()
WHERE status = 'processing' 
AND updated_at < NOW() - INTERVAL '2 hours';

-- 5. Verify cleanup results
SELECT 
    'CLEANUP RESULTS' as analysis_type,
    status,
    COUNT(*) as remaining_items,
    ROUND(AVG(EXTRACT(EPOCH FROM (NOW() - created_at))/3600), 2) as avg_hours_in_queue
FROM content_queue 
GROUP BY status
ORDER BY remaining_items DESC;

-- 6. Check if there are any orphaned articles that need attention
SELECT 
    'ORPHANED ARTICLES CHECK' as analysis_type,
    a.id,
    a.title,
    a.workflow_stage,
    a.created_at,
    ROUND(EXTRACT(EPOCH FROM (NOW() - a.created_at))/3600, 2) as hours_since_creation
FROM articles a
LEFT JOIN content_queue cq ON a.id = cq.article_id
WHERE cq.id IS NULL 
AND a.workflow_stage IN ('queued_for_generation', 'generating_banner')
AND a.created_at < NOW() - INTERVAL '24 hours'
ORDER BY a.created_at DESC; 