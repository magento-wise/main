-- Reactivate the most recent YouTube API key that looks valid
UPDATE youtube_api_keys 
SET is_active = true, updated_at = now()
WHERE api_key LIKE 'AIzaSy%' 
AND error_count = 0
ORDER BY created_at DESC
LIMIT 1;