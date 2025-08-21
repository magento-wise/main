-- 3. CHECK CONTENT QUEUE FOR PROCESSING ITEMS
SELECT 
    id,
    status,
    created_at,
    client_id,
    content_type,
    ROUND(EXTRACT(EPOCH FROM (NOW() - created_at))/3600, 2) as hours_in_queue
FROM content_queue 
WHERE status IN ('pending', 'processing')
ORDER BY created_at ASC; 