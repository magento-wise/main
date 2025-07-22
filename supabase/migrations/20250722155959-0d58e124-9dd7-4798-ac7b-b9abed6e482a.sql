-- Update YouTube API key to the new unrestricted key
UPDATE youtube_api_keys 
SET 
  api_key = 'AIzaSyAveV_rGNa6u1bNQzfuRmVHb8WWZg5rU2c',
  is_active = true,
  daily_quota_used = 0,
  error_count = 0,
  last_error = null,
  updated_at = now()
WHERE is_active = true;

-- If no active keys exist, insert the new one
INSERT INTO youtube_api_keys (api_key, is_active, daily_quota_used, error_count, daily_quota_limit)
SELECT 'AIzaSyAveV_rGNa6u1bNQzfuRmVHb8WWZg5rU2c', true, 0, 0, 10000
WHERE NOT EXISTS (SELECT 1 FROM youtube_api_keys WHERE is_active = true);