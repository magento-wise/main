-- Check if there are any pending previews in the database
SELECT 
  id,
  video_title,
  status,
  created_at,
  customer_id,
  user_id
FROM article_previews 
WHERE status = 'pending'
ORDER BY created_at DESC;

-- Check all preview statuses
SELECT 
  status, 
  COUNT(*) as count 
FROM article_previews 
GROUP BY status 
ORDER BY count DESC;

-- Check if there are any previews at all
SELECT 
  COUNT(*) as total_previews
FROM article_previews;

-- Check if there are any articles
SELECT 
  COUNT(*) as total_articles
FROM articles; 