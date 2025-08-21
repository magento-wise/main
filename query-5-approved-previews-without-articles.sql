-- 5. CHECK APPROVED PREVIEWS WITHOUT LINKED ARTICLES
SELECT 
    id,
    suggested_title,
    status,
    approved_at,
    created_at,
    generation_article_id
FROM article_previews 
WHERE status = 'approved'
AND generation_article_id IS NULL
ORDER BY approved_at DESC
LIMIT 10; 