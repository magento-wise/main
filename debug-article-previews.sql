-- Check article_previews table status
-- 1. Count total article previews
SELECT COUNT(*) as total_previews 
FROM article_previews;

-- 2. Count by status
SELECT 
    CASE 
        WHEN status IS NULL THEN 'pending (null)'
        ELSE status 
    END as preview_status,
    COUNT(*) as count
FROM article_previews
GROUP BY status
ORDER BY count DESC;

-- 3. Check recent previews (last 7 days)
SELECT 
    id,
    video_id,
    suggested_title,
    status,
    created_at,
    user_id
FROM article_previews
WHERE created_at > NOW() - INTERVAL '7 days'
ORDER BY created_at DESC
LIMIT 10;

-- 4. Check if we have any previews with null status (should show in New Suggestions)
SELECT COUNT(*) as pending_previews
FROM article_previews
WHERE status IS NULL;

-- 5. Check previews by user
SELECT 
    user_id,
    COUNT(*) as preview_count,
    MAX(created_at) as last_created
FROM article_previews
GROUP BY user_id
ORDER BY preview_count DESC;

-- 6. Check if historical processing created any previews
SELECT 
    COUNT(*) as historical_previews,
    MIN(created_at) as first_created,
    MAX(created_at) as last_created
FROM article_previews
WHERE created_at > NOW() - INTERVAL '24 hours';