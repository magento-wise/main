-- Migrate active YouTube API keys to the new external_api_keys table
INSERT INTO external_api_keys (provider, api_key, status, daily_usage, daily_limit, error_count, last_used_at)
SELECT 
  'youtube'::api_provider_type as provider,
  api_key,
  CASE 
    WHEN is_active = true THEN 'active'::api_key_status
    ELSE 'disabled'::api_key_status
  END as status,
  daily_quota_used as daily_usage,
  daily_quota_limit as daily_limit,
  error_count,
  last_used_at
FROM youtube_api_keys 
WHERE is_active = true
ON CONFLICT DO NOTHING;