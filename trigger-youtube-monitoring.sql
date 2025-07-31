-- Manual YouTube Monitoring Trigger
-- Use this to manually trigger YouTube monitoring for testing

-- 1. GET ALL ACTIVE CHANNELS THAT NEED MONITORING
SELECT 
    'ACTIVE CHANNELS FOR MONITORING' as info,
    yc.id,
    yc.channel_name,
    yc.channel_id,
    yc.customer_id,
    yc.monitoring_status,
    yc.last_checked_at,
    c.email as customer_email,
    c.automation_status
FROM youtube_channels yc
JOIN customers c ON yc.customer_id = c.id
WHERE yc.active_status = true
AND yc.monitoring_status = 'active'
ORDER BY yc.last_checked_at ASC NULLS FIRST;

-- 2. MANUAL TRIGGER FOR SPECIFIC CHANNEL (replace with actual channel_id)
-- This would be called via the YouTube monitor function
-- Example: Call the youtube-monitor function with:
/*
{
  "channelId": "UC_ACTUAL_CHANNEL_ID",
  "customerId": "customer-uuid",
  "userId": "user-uuid",
  "trigger": "manual",
  "forceLatest": true
}
*/

-- 3. CHECK IF MONITORING FUNCTION IS ACCESSIBLE
SELECT 
    'FUNCTION ACCESS CHECK' as info,
    'youtube-monitor' as function_name,
    'Check if function is deployed and accessible via Supabase dashboard' as note;

-- 4. CHECK SCHEDULER STATUS
SELECT 
    'SCHEDULER CHECK' as info,
    'schedule-youtube-monitor' as function_name,
    'Check if scheduler is running via Supabase dashboard' as note;

-- 5. FORCE RESET CHANNEL FOR TESTING
-- Uncomment and modify the channel_id to test a specific channel
/*
UPDATE youtube_channels 
SET 
    last_checked_at = NULL,
    monitoring_status = 'active',
    last_monitoring_error = NULL,
    next_retry_at = NULL,
    retry_attempts = 0
WHERE channel_id = 'YOUR_CHANNEL_ID_HERE';
*/

-- 6. CHECK API KEYS AVAILABILITY
SELECT 
    'API KEYS STATUS' as info,
    COUNT(*) as total_keys,
    COUNT(CASE WHEN is_valid = true THEN 1 END) as valid_keys,
    COUNT(CASE WHEN daily_quota_used < daily_quota_limit THEN 1 END) as available_keys
FROM platform_api_keys 
WHERE platform = 'youtube';

-- 7. MANUAL PREVIEW GENERATION TEST
-- This would create a test preview for a specific video
-- Replace with actual video_id and customer_id
/*
INSERT INTO article_previews (
    customer_id,
    user_id,
    video_id,
    channel_name,
    video_title,
    video_url,
    suggested_title,
    summary,
    strategic_value,
    strategic_fit,
    status,
    created_at
) VALUES (
    'customer-uuid-here',
    'user-uuid-here',
    'video-id-here',
    'Test Channel',
    'Test Video Title',
    'https://www.youtube.com/watch?v=video-id-here',
    'Test Suggested Title',
    'Test summary content',
    'Test strategic value',
    'Test strategic fit',
    'pending',
    NOW()
);
*/ 