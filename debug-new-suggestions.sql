-- Debug New Suggestions Issue
-- This script helps identify why new suggestions aren't appearing

-- 1. CHECK IF THERE ARE ANY ARTICLE PREVIEWS AT ALL
SELECT 
    'ALL ARTICLE PREVIEWS' as check_type,
    COUNT(*) as total_previews,
    COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_previews,
    COUNT(CASE WHEN status = 'approved' THEN 1 END) as approved_previews,
    COUNT(CASE WHEN status = 'rejected' THEN 1 END) as rejected_previews,
    COUNT(CASE WHEN created_at >= NOW() - INTERVAL '24 hours' THEN 1 END) as last_24h,
    COUNT(CASE WHEN created_at >= NOW() - INTERVAL '7 days' THEN 1 END) as last_7d
FROM article_previews;

-- 2. CHECK RECENT PREVIEWS WITH DETAILS
SELECT 
    'RECENT PREVIEWS DETAIL' as check_type,
    id,
    suggested_title,
    status,
    created_at,
    video_id,
    channel_name,
    youtube_upload_date,
    youtube_view_count,
    ROUND(EXTRACT(EPOCH FROM (NOW() - created_at))/3600, 2) as hours_ago
FROM article_previews 
WHERE created_at >= NOW() - INTERVAL '7 days'
ORDER BY created_at DESC
LIMIT 10;

-- 3. CHECK YOUTUBE CHANNELS STATUS
SELECT 
    'YOUTUBE CHANNELS' as check_type,
    id,
    channel_name,
    channel_id,
    active_status,
    monitoring_status,
    last_checked_at,
    last_monitoring_error,
    ROUND(EXTRACT(EPOCH FROM (NOW() - COALESCE(last_checked_at, created_at)))/3600, 2) as hours_since_last_check
FROM youtube_channels 
ORDER BY last_checked_at DESC NULLS LAST;

-- 4. CHECK IF MONITORING IS ACTUALLY RUNNING
SELECT 
    'MONITORING STATUS' as check_type,
    COUNT(*) as total_channels,
    COUNT(CASE WHEN active_status = true THEN 1 END) as active_channels,
    COUNT(CASE WHEN monitoring_status = 'active' THEN 1 END) as monitoring_active,
    COUNT(CASE WHEN monitoring_status = 'error' THEN 1 END) as monitoring_error,
    COUNT(CASE WHEN last_checked_at IS NOT NULL THEN 1 END) as channels_ever_checked
FROM youtube_channels;

-- 5. CHECK FOR RECENT YOUTUBE VIDEOS (if any)
SELECT 
    'RECENT YOUTUBE VIDEOS' as check_type,
    COUNT(*) as total_videos,
    COUNT(CASE WHEN created_at >= NOW() - INTERVAL '7 days' THEN 1 END) as last_7d
FROM youtube_videos;

-- 6. CHECK FUNCTION LOGS (if available)
SELECT 
    'FUNCTION LOGS' as check_type,
    'Check Supabase dashboard for function execution logs' as note,
    'https://supabase.com/dashboard/project/vlqrmcmgcspcpwubvhwi/functions' as dashboard_url;

-- 7. CHECK API KEYS STATUS
SELECT 
    'API KEYS STATUS' as check_type,
    COUNT(*) as total_keys,
    COUNT(CASE WHEN is_valid = true THEN 1 END) as valid_keys,
    COUNT(CASE WHEN daily_quota_used < daily_quota_limit THEN 1 END) as available_keys,
    AVG(daily_quota_used::float / daily_quota_limit::float * 100) as avg_usage_percent
FROM platform_api_keys 
WHERE platform = 'youtube';

-- 8. CHECK CUSTOMER AUTOMATION STATUS
SELECT 
    'CUSTOMER AUTOMATION' as check_type,
    c.id,
    c.email,
    c.automation_status,
    COUNT(yc.id) as active_channels
FROM customers c
LEFT JOIN youtube_channels yc ON c.id = yc.customer_id AND yc.active_status = true
GROUP BY c.id, c.email, c.automation_status
ORDER BY active_channels DESC;

-- 9. MANUAL TRIGGER TEST
SELECT 
    'MANUAL TRIGGER TEST' as check_type,
    'To manually trigger monitoring, call the schedule-youtube-monitor function' as instruction,
    'This will force check all active channels for new videos' as note; 