-- Update YouTube API key to the new unrestricted key
UPDATE youtube_api_keys 
SET 
  api_key = 'AIzaSyAveV_rGNa6u1bNQzfuRmVHb8WWZg5rU2c',
  is_active = true,
  daily_quota_used = 0,
  error_count = 0,
  status = 'active',
  updated_at = now()
WHERE is_active = true;

-- If no active keys exist, insert the new one
INSERT INTO youtube_api_keys (api_key, is_active, status, daily_quota_used, error_count)
SELECT 'AIzaSyAveV_rGNa6u1bNQzfuRmVHb8WWZg5rU2c', true, 'active', 0, 0
WHERE NOT EXISTS (SELECT 1 FROM youtube_api_keys WHERE is_active = true);