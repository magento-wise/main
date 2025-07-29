-- 4. CHECK THE SINGLE PENDING PREVIEW
SELECT 
    id,
    suggested_title,
    status,
    created_at,
    user_id,
    customer_id,
    video_id,
    generation_article_id,
    summary,
    strategic_value
FROM article_previews 
WHERE status = 'pending'
ORDER BY created_at DESC; 