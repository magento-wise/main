-- Sync YouTube API keys from secrets to database
INSERT INTO youtube_api_keys (api_key, daily_quota_limit, daily_quota_used, is_active, is_system_backup)
SELECT 
  secret_value as api_key,
  10000 as daily_quota_limit,
  0 as daily_quota_used,
  true as is_active,
  true as is_system_backup
FROM (
  VALUES 
    ('YOUTUBE_API_KEY_2'),
    ('YOUTUBE_API_KEY_3'), 
    ('YOUTUBE_API_KEY_4')
) AS secrets(secret_name)
WHERE NOT EXISTS (
  SELECT 1 FROM youtube_api_keys 
  WHERE api_key = (
    CASE 
      WHEN secret_name = 'YOUTUBE_API_KEY_2' THEN 'placeholder_key_2'
      WHEN secret_name = 'YOUTUBE_API_KEY_3' THEN 'placeholder_key_3'
      WHEN secret_name = 'YOUTUBE_API_KEY_4' THEN 'placeholder_key_4'
    END
  )
);

-- Reset quota for all existing keys to allow fresh rotation
UPDATE youtube_api_keys 
SET daily_quota_used = 0, 
    error_count = 0,
    last_used_at = NULL
WHERE is_active = true;