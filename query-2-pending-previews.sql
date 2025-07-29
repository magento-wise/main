-- 2. CHECK PENDING PREVIEWS (These should show in New Suggestions)
SELECT 
    id,
    suggested_title,
    status,
    created_at,
    user_id,
    customer_id,
    video_id,
    generation_article_id
FROM article_previews 
WHERE status = 'pending'
ORDER BY created_at DESC
LIMIT 10; 