-- Check for pending article previews
SELECT 
  id,
  video_id,
  suggested_title,
  status,
  created_at,
  user_id,
  customer_id
FROM article_previews 
WHERE status = 'pending'
ORDER BY created_at DESC
LIMIT 10;

-- Check all preview statuses
SELECT 
  status,
  COUNT(*) as count
FROM article_previews 
GROUP BY status
ORDER BY count DESC;

-- Check recent previews with their status
SELECT 
  id,
  video_id,
  suggested_title,
  status,
  created_at
FROM article_previews 
ORDER BY created_at DESC
LIMIT 20; 