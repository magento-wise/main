-- Reactivate the most recent YouTube API key that looks valid
WITH most_recent_key AS (
  SELECT id 
  FROM youtube_api_keys 
  WHERE api_key LIKE 'AIzaSy%' 
  AND error_count = 0
  ORDER BY created_at DESC
  LIMIT 1
)
UPDATE youtube_api_keys 
SET is_active = true, updated_at = now()
WHERE id IN (SELECT id FROM most_recent_key);