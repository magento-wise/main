-- Check YouTube API keys configuration
-- This helps verify that API keys are properly set up for transcript extraction

-- Check if youtube_api_keys table exists and has data
SELECT 
  'youtube_api_keys' as table_name,
  COUNT(*) as key_count,
  COUNT(CASE WHEN status = 'active' THEN 1 END) as active_keys,
  COUNT(CASE WHEN status = 'inactive' THEN 1 END) as inactive_keys
FROM youtube_api_keys;

-- Check sample API keys (without exposing the actual keys)
SELECT 
  id,
  status,
  daily_quota_used,
  created_at,
  updated_at,
  CASE 
    WHEN api_key IS NOT NULL AND LENGTH(api_key) > 20 THEN 'Key present'
    ELSE 'No key or invalid'
  END as key_status
FROM youtube_api_keys
ORDER BY status DESC, created_at DESC
LIMIT 5;

-- Check if there are any API keys with high quota usage
SELECT 
  id,
  status,
  daily_quota_used,
  created_at
FROM youtube_api_keys
WHERE daily_quota_used > 8000  -- Close to daily limit
ORDER BY daily_quota_used DESC;

-- Check if we have any working API keys
SELECT 
  'Working API Keys' as status,
  COUNT(CASE WHEN status = 'active' AND api_key IS NOT NULL THEN 1 END) as count
FROM youtube_api_keys
UNION ALL
SELECT 
  'Total API Keys' as status,
  COUNT(*) as count
FROM youtube_api_keys;
