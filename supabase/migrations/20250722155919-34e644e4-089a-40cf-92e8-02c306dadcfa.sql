-- Add new unrestricted YouTube API key
INSERT INTO platform_api_keys (
  provider,
  api_key,
  daily_quota_limit,
  daily_quota_used,
  status,
  priority,
  created_at,
  updated_at
) VALUES (
  'youtube',
  'AIzaSyAveV_rGNa6u1bNQzfuRmVHb8WWZg5rU2c',
  10000,
  0,
  'active',
  1,
  NOW(),
  NOW()
) 
ON CONFLICT (api_key) DO UPDATE SET
  status = 'active',
  priority = 1,
  updated_at = NOW();