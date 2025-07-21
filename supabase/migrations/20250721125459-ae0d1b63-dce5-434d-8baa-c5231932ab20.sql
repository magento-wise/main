-- Add the new YouTube API key with fresh quota
INSERT INTO youtube_api_keys (
  api_key,
  is_active,
  daily_quota_used,
  daily_quota_limit,
  created_at,
  last_quota_reset_at
) VALUES (
  'AIzaSyAOz5FbeRkqoiHYGyF5FOPy41yXLDoKTyc',
  true,
  0,
  10000,
  now(),
  now()
);

-- Deactivate the over-quota key
UPDATE youtube_api_keys 
SET is_active = false 
WHERE daily_quota_used > daily_quota_limit;