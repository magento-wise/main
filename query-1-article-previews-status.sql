-- 1. CHECK ARTICLE PREVIEWS STATUS
SELECT 
    status,
    COUNT(*) as count,
    COUNT(CASE WHEN created_at >= NOW() - INTERVAL '7 days' THEN 1 END) as last_7_days,
    COUNT(CASE WHEN created_at >= NOW() - INTERVAL '24 hours' THEN 1 END) as last_24_hours
FROM article_previews 
GROUP BY status
ORDER BY count DESC; 