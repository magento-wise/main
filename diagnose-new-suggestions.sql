-- Comprehensive New Suggestions Diagnostic
-- Run this to identify why new YouTube video suggestions aren't appearing

-- 1. CHECK YOUTUBE CHANNELS STATUS
SELECT 
    'YOUTUBE CHANNELS STATUS' as analysis_type,
    id,
    channel_name,
    channel_id,
    active_status,
    monitoring_status,
    last_checked_at,
    last_monitoring_error,
    retry_attempts,
    next_retry_at,
    ROUND(EXTRACT(EPOCH FROM (NOW() - COALESCE(last_checked_at, created_at)))/3600, 2) as hours_since_last_check
FROM youtube_channels 
ORDER BY last_checked_at DESC NULLS LAST;

-- 2. CHECK RECENT ARTICLE PREVIEWS
SELECT 
    'RECENT ARTICLE PREVIEWS' as analysis_type,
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
ORDER BY created_at DESC;

-- 3. CHECK PENDING PREVIEWS (These should show in New Suggestions)
SELECT 
    'PENDING PREVIEWS' as analysis_type,
    COUNT(*) as total_pending,
    COUNT(CASE WHEN created_at >= NOW() - INTERVAL '24 hours' THEN 1 END) as last_24h,
    COUNT(CASE WHEN created_at >= NOW() - INTERVAL '7 days' THEN 1 END) as last_7d
FROM article_previews 
WHERE status = 'pending';

-- 4. CHECK YOUTUBE API KEYS STATUS
SELECT 
    'YOUTUBE API KEYS' as analysis_type,
    COUNT(*) as total_keys,
    COUNT(CASE WHEN is_valid = true THEN 1 END) as valid_keys,
    COUNT(CASE WHEN daily_quota_used < daily_quota_limit THEN 1 END) as available_keys,
    AVG(daily_quota_used::float / daily_quota_limit::float * 100) as avg_usage_percent
FROM platform_api_keys 
WHERE platform = 'youtube';

-- 5. CHECK CONTENT QUEUE FOR STUCK ITEMS
SELECT 
    'CONTENT QUEUE STATUS' as analysis_type,
    status,
    COUNT(*) as count,
    AVG(EXTRACT(EPOCH FROM (NOW() - created_at))/3600) as avg_hours_in_queue
FROM content_queue 
WHERE created_at >= NOW() - INTERVAL '24 hours'
GROUP BY status;

-- 6. CHECK FOR DUPLICATE VIDEO PROCESSING
SELECT 
    'DUPLICATE VIDEO CHECK' as analysis_type,
    video_id,
    COUNT(*) as preview_count,
    array_agg(status) as statuses,
    array_agg(created_at) as created_dates
FROM article_previews 
WHERE video_id IS NOT NULL
GROUP BY video_id 
HAVING COUNT(*) > 1
ORDER BY preview_count DESC;

-- 7. CHECK YOUTUBE MONITORING FUNCTION STATUS
SELECT 
    'FUNCTION STATUS' as analysis_type,
    'youtube-monitor' as function_name,
    'Check if function is deployed and accessible' as note;

-- 8. CHECK SCHEDULER STATUS
SELECT 
    'SCHEDULER STATUS' as analysis_type,
    'schedule-youtube-monitor' as function_name,
    'Check if scheduler is running' as note;

-- 9. CHECK FOR ORPHANED PREVIEWS
SELECT 
    'ORPHANED PREVIEWS' as analysis_type,
    COUNT(*) as orphaned_count
FROM article_previews 
WHERE status = 'approved' 
AND generation_article_id IS NULL;

-- 10. CHECK CUSTOMER AUTOMATION STATUS
SELECT 
    'CUSTOMER AUTOMATION' as analysis_type,
    c.id,
    c.email,
    c.automation_status,
    COUNT(yc.id) as active_channels
FROM customers c
LEFT JOIN youtube_channels yc ON c.id = yc.customer_id AND yc.active_status = true
GROUP BY c.id, c.email, c.automation_status
ORDER BY active_channels DESC; 