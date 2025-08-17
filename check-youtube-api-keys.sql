-- Check YouTube API Keys Status
-- This script will help diagnose the channel validation issue

-- 1. Check youtube_api_keys table for YouTube keys
SELECT 'YOUTUBE API KEYS - OVERVIEW' as check_type,
       COUNT(*) as total_keys,
       COUNT(*) FILTER (WHERE is_active = true) as active_keys,
       COUNT(*) FILTER (WHERE is_active = false) as inactive_keys,
       COUNT(*) FILTER (WHERE api_key LIKE 'AIza%') as valid_format_keys
FROM youtube_api_keys;

-- 2. Show all YouTube API keys with their status
SELECT 'YOUTUBE API KEYS DETAILS' as check_type,
       id,
       is_active,
       daily_quota_used,
       daily_quota_limit,
       error_count,
       created_at,
       updated_at,
       CASE 
         WHEN api_key LIKE 'AIza%' THEN 'Valid Format'
         ELSE 'Invalid Format'
       END as format_status,
       LEFT(api_key, 10) || '...' as key_preview
FROM youtube_api_keys
ORDER BY created_at DESC;

-- 3. Check if there are any active keys
SELECT 'ACTIVE YOUTUBE API KEYS' as check_type,
       COUNT(*) as active_count
FROM youtube_api_keys
WHERE is_active = true 
  AND api_key LIKE 'AIza%';

-- 4. Check keys with high quota usage
SELECT 'HIGH QUOTA USAGE KEYS' as check_type,
       id,
       is_active,
       daily_quota_used,
       daily_quota_limit,
       ROUND((daily_quota_used::float / daily_quota_limit::float) * 100, 2) as usage_percentage
FROM youtube_api_keys
WHERE daily_quota_used > (daily_quota_limit * 0.8)  -- 80% or more used
ORDER BY usage_percentage DESC;

-- 5. Check keys with errors
SELECT 'KEYS WITH ERRORS' as check_type,
       id,
       is_active,
       error_count,
       daily_quota_used,
       daily_quota_limit,
       created_at
FROM youtube_api_keys
WHERE error_count > 0
ORDER BY error_count DESC;
