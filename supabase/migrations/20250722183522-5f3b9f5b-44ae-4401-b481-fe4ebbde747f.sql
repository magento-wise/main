-- First, add a unique constraint to the platform_api_keys table on api_key
ALTER TABLE platform_api_keys ADD CONSTRAINT platform_api_keys_api_key_key UNIQUE (api_key);

-- Now, migrate the active YouTube API key to platform_api_keys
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
ON CONFLICT (api_key) DO UPDATE SET
  status = 'active',
  daily_quota_used = EXCLUDED.daily_quota_used,
  error_count = EXCLUDED.error_count,
  last_used_at = EXCLUDED.last_used_at,
  updated_at = now();