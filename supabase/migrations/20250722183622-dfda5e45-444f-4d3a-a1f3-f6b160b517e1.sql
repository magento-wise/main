-- Activate and update the most current YouTube API key in platform_api_keys with data from youtube_api_keys
UPDATE platform_api_keys 
SET 
  status = 'active',
  daily_quota_used = (SELECT daily_quota_used FROM youtube_api_keys WHERE is_active = true AND api_key LIKE 'AIzaSy%' LIMIT 1),
  error_count = (SELECT error_count FROM youtube_api_keys WHERE is_active = true AND api_key LIKE 'AIzaSy%' LIMIT 1),
  last_used_at = (SELECT last_used_at FROM youtube_api_keys WHERE is_active = true AND api_key LIKE 'AIzaSy%' LIMIT 1),
  updated_at = now(),
  priority = 1
WHERE provider = 'youtube'
AND api_key = 'AIzaSyAveV_rGNa6u1bNQzfuRmVHb8WWZg5rU2c';

-- If for some reason the key doesn't exist in platform_api_keys, insert it
INSERT INTO platform_api_keys (
  provider,
  api_key,
  daily_quota_limit,
  daily_quota_used,
  error_count,
  status,
  priority,
  last_used_at,
  created_at,
  updated_at
)
SELECT 
  'youtube' as provider,
  api_key,
  daily_quota_limit,
  daily_quota_used,
  error_count,
  'active' as status,
  1 as priority,
  last_used_at,
  created_at,
  updated_at
FROM youtube_api_keys
WHERE is_active = true
AND api_key LIKE 'AIzaSy%'
AND NOT EXISTS (
  SELECT 1 FROM platform_api_keys 
  WHERE provider = 'youtube' 
  AND api_key = (SELECT api_key FROM youtube_api_keys WHERE is_active = true AND api_key LIKE 'AIzaSy%' LIMIT 1)
)
LIMIT 1;