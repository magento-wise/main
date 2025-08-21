-- Comprehensive YouTube New Suggestions Diagnostic
-- This script will identify why new suggestions aren't appearing in Channel Manager

-- =============================================================================
-- STEP 1: CHECK YOUTUBE CHANNELS STATUS
-- =============================================================================

SELECT 
    'YOUTUBE CHANNELS STATUS' as analysis_type,
    COUNT(*) as total_channels,
    COUNT(CASE WHEN active_status = true THEN 1 END) as active_channels,
    COUNT(CASE WHEN active_status = false THEN 1 END) as inactive_channels,
    COUNT(CASE WHEN last_checked_at IS NULL THEN 1 END) as never_checked,
    COUNT(CASE WHEN last_checked_at < NOW() - INTERVAL '24 hours' THEN 1 END) as not_checked_24h,
    COUNT(CASE WHEN last_monitoring_error IS NOT NULL THEN 1 END) as channels_with_errors
FROM youtube_channels;

-- =============================================================================
-- STEP 2: CHECK RECENT ARTICLE PREVIEWS
-- =============================================================================

SELECT 
    'RECENT ARTICLE PREVIEWS' as analysis_type,
    COUNT(*) as total_previews,
    COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_previews,
    COUNT(CASE WHEN status = 'approved' THEN 1 END) as approved_previews,
    COUNT(CASE WHEN status = 'rejected' THEN 1 END) as rejected_previews,
    COUNT(CASE WHEN created_at >= NOW() - INTERVAL '24 hours' THEN 1 END) as last_24h,
    COUNT(CASE WHEN created_at >= NOW() - INTERVAL '7 days' THEN 1 END) as last_7d
FROM article_previews;

-- =============================================================================
-- STEP 3: CHECK CRON JOBS STATUS
-- =============================================================================

SELECT 
    'CRON JOBS STATUS' as analysis_type,
    jobname,
    active,
    schedule,
    last_run,
    next_run,
    CASE 
        WHEN last_run IS NULL THEN 'Never run'
        WHEN last_run < NOW() - INTERVAL '1 hour' THEN 'Stale'
        ELSE 'Recent'
    END as run_status
FROM cron.job 
WHERE jobname LIKE '%youtube%' OR jobname LIKE '%monitor%' OR jobname LIKE '%scan%';

-- =============================================================================
-- STEP 4: CHECK YOUTUBE API KEYS
-- =============================================================================

SELECT 
    'YOUTUBE API KEYS' as analysis_type,
    COUNT(*) as total_keys,
    COUNT(CASE WHEN is_valid = true THEN 1 END) as valid_keys,
    COUNT(CASE WHEN daily_quota_used < daily_quota_limit THEN 1 END) as available_keys,
    ROUND(AVG(daily_quota_used::float / daily_quota_limit::float * 100), 2) as avg_usage_percent
FROM platform_api_keys 
WHERE platform = 'youtube';

-- =============================================================================
-- STEP 5: CHECK SYSTEM CONFIG
-- =============================================================================

SELECT 
    'SYSTEM CONFIG' as analysis_type,
    config_key,
    config_value,
    updated_at
FROM system_config 
WHERE config_key IN ('system_health', 'enable_auto_monitoring', 'monitoring_interval_hours');

-- =============================================================================
-- STEP 6: DETAILED CHANNEL ANALYSIS
-- =============================================================================

SELECT 
    'DETAILED CHANNEL ANALYSIS' as analysis_type,
    id,
    channel_name,
    channel_id,
    active_status,
    last_checked_at,
    last_monitoring_error,
    retry_attempts,
    next_retry_at,
    ROUND(EXTRACT(EPOCH FROM (NOW() - COALESCE(last_checked_at, created_at)))/3600, 2) as hours_since_last_check
FROM youtube_channels 
ORDER BY last_checked_at DESC NULLS LAST
LIMIT 10;

-- =============================================================================
-- STEP 7: RECENT ARTICLE PREVIEWS DETAIL
-- =============================================================================

SELECT 
    'RECENT ARTICLE PREVIEWS DETAIL' as analysis_type,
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

-- =============================================================================
-- STEP 8: CHECK FOR STUCK PROCESSES
-- =============================================================================

SELECT 
    'STUCK PROCESSES' as analysis_type,
    'youtube_channels' as table_name,
    COUNT(*) as stuck_channels
FROM youtube_channels 
WHERE active_status = true 
AND (last_checked_at IS NULL OR last_checked_at < NOW() - INTERVAL '24 hours');

-- =============================================================================
-- STEP 9: CHECK CONTENT QUEUE
-- =============================================================================

SELECT 
    'CONTENT QUEUE STATUS' as analysis_type,
    status,
    COUNT(*) as count,
    ROUND(AVG(EXTRACT(EPOCH FROM (NOW() - created_at))/3600), 2) as avg_hours_in_queue
FROM content_queue 
WHERE created_at >= NOW() - INTERVAL '7 days'
GROUP BY status
ORDER BY count DESC;

-- =============================================================================
-- STEP 10: SUMMARY AND RECOMMENDATIONS
-- =============================================================================

SELECT 
    'SUMMARY AND RECOMMENDATIONS' as analysis_type,
    CASE 
        WHEN (SELECT COUNT(*) FROM youtube_channels WHERE active_status = true) = 0 
        THEN '❌ NO ACTIVE YOUTUBE CHANNELS - Add channels via Channel Manager'
        WHEN (SELECT COUNT(*) FROM youtube_channels WHERE active_status = true AND last_checked_at IS NULL) > 0
        THEN '❌ CHANNELS NEVER CHECKED - Cron jobs may not be running'
        WHEN (SELECT COUNT(*) FROM platform_api_keys WHERE platform = 'youtube' AND is_valid = true) = 0
        THEN '❌ NO VALID YOUTUBE API KEYS - Check API key configuration'
        WHEN (SELECT COUNT(*) FROM article_previews WHERE status = 'pending') = 0
        THEN '❌ NO PENDING PREVIEWS - YouTube monitor may not be working'
        ELSE '✅ SYSTEM APPEARS TO BE WORKING - Check individual components'
    END as overall_status,
    (SELECT COUNT(*) FROM youtube_channels WHERE active_status = true) as active_channels,
    (SELECT COUNT(*) FROM article_previews WHERE status = 'pending') as pending_previews,
    (SELECT COUNT(*) FROM platform_api_keys WHERE platform = 'youtube' AND is_valid = true) as valid_api_keys;
