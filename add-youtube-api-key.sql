-- Add YouTube API Key
-- Replace 'YOUR_YOUTUBE_API_KEY_HERE' with your actual YouTube API key

-- First, check if we need to add a key
SELECT 'CURRENT API KEYS STATUS' as check_type,
       COUNT(*) as total_keys,
       COUNT(*) FILTER (WHERE is_active = true) as active_keys
FROM youtube_api_keys;

-- Add a new YouTube API key (replace with your actual key)
-- INSERT INTO youtube_api_keys (
--   api_key,
--   daily_quota_limit,
--   daily_quota_used,
--   is_active,
--   error_count
-- ) VALUES (
--   'YOUR_YOUTUBE_API_KEY_HERE',  -- Replace this with your actual API key
--   10000,  -- Daily quota limit
--   0,      -- Current usage
--   true,   -- Active
--   0       -- Error count
-- );

-- To activate an existing key:
-- UPDATE youtube_api_keys 
-- SET is_active = true, 
--     error_count = 0,
--     daily_quota_used = 0
-- WHERE id = 'your-key-id-here';

-- To reset quota for all keys:
-- UPDATE youtube_api_keys 
-- SET daily_quota_used = 0,
--     error_count = 0,
--     updated_at = NOW()
-- WHERE is_active = true;
