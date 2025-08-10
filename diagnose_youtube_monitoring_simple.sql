-- Simple YouTube Monitoring Diagnostic
-- Execute this in Supabase SQL Editor to identify monitoring issues

-- =============================================================================
-- STEP 1: CHECK CHANNEL STATUS
-- =============================================================================

SELECT
  'CHANNEL_STATUS_CHECK' as check_name,
  COUNT(*) as total_channels,
  COUNT(CASE WHEN active_status = true THEN 1 END) as active_channels,
  COUNT(CASE WHEN active_status = false THEN 1 END) as inactive_channels,
  COUNT(CASE WHEN monitoring_status = 'active' THEN 1 END) as monitoring_active,
  COUNT(CASE WHEN monitoring_status = 'error' THEN 1 END) as monitoring_error,
  COUNT(CASE WHEN monitoring_status = 'disabled' THEN 1 END) as monitoring_disabled,
  COUNT(CASE WHEN monitoring_status IS NULL THEN 1 END) as monitoring_null
FROM youtube_channels;

-- =============================================================================
-- STEP 2: CHECK API KEYS
-- =============================================================================

SELECT
  'API_KEYS_CHECK' as check_name,
  COUNT(*) as total_youtube_keys,
  COUNT(CASE WHEN status = 'active' THEN 1 END) as active_youtube_keys,
  COUNT(CASE WHEN status != 'active' THEN 1 END) as inactive_youtube_keys
FROM youtube_api_keys;

-- =============================================================================
-- STEP 3: CHECK RECENT MONITORING ACTIVITY
-- =============================================================================

SELECT
  'RECENT_MONITORING_ACTIVITY' as check_name,
  COUNT(*) as total_channels,
  COUNT(CASE WHEN last_checked_at > NOW() - INTERVAL '1 hour' THEN 1 END) as checked_last_hour,
  COUNT(CASE WHEN last_checked_at > NOW() - INTERVAL '24 hours' THEN 1 END) as checked_last_24h,
  COUNT(CASE WHEN last_checked_at > NOW() - INTERVAL '7 days' THEN 1 END) as checked_last_week,
  COUNT(CASE WHEN last_checked_at IS NULL THEN 1 END) as never_checked
FROM youtube_channels
WHERE active_status = true;

-- =============================================================================
-- STEP 4: CHECK FOR STUCK CHANNELS
-- =============================================================================

SELECT
  'STUCK_CHANNELS_CHECK' as check_name,
  channel_name,
  channel_id,
  monitoring_status,
  last_checked_at,
  last_monitoring_error,
  CASE 
    WHEN last_checked_at IS NULL THEN 'Never checked'
    WHEN last_checked_at < NOW() - INTERVAL '7 days' THEN 'Not checked in 7+ days'
    WHEN monitoring_status = 'error' THEN 'Error status'
    ELSE 'OK'
  END as issue_type
FROM youtube_channels
WHERE active_status = true
AND (
  last_checked_at IS NULL OR
  last_checked_at < NOW() - INTERVAL '7 days' OR
  monitoring_status = 'error'
);

-- =============================================================================
-- STEP 5: CHECK SYSTEM CONFIG (IF EXISTS)
-- =============================================================================

SELECT
  'SYSTEM_CONFIG_CHECK' as check_name,
  CASE 
    WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_config') 
    THEN 'Table exists'
    ELSE 'Table does not exist'
  END as table_status,
  CASE 
    WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'system_config') 
    THEN (SELECT enable_auto_monitoring FROM system_config LIMIT 1)
    ELSE 'Unknown'
  END as auto_monitoring_enabled;

-- =============================================================================
-- STEP 6: CHECK CRON JOB
-- =============================================================================

SELECT
  'CRON_JOB_CHECK' as check_name,
  CASE 
    WHEN EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'youtube-monitoring-schedule') 
    THEN 'Cron job exists'
    ELSE 'No cron job found'
  END as cron_status,
  CASE 
    WHEN EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'youtube-monitoring-schedule') 
    THEN (SELECT active FROM cron.job WHERE jobname = 'youtube-monitoring-schedule')
    ELSE false
  END as cron_active;

-- =============================================================================
-- STEP 7: SIMPLE FINAL DIAGNOSIS
-- =============================================================================

SELECT
  'FINAL_DIAGNOSIS' as summary_type,
  CASE 
    WHEN (SELECT COUNT(*) FROM youtube_channels WHERE active_status = true) = 0 
    THEN '❌ No active channels found'
    WHEN (SELECT COUNT(*) FROM youtube_channels WHERE active_status = true AND monitoring_status = 'active') = 0 
    THEN '❌ No channels with active monitoring'
    WHEN (SELECT COUNT(*) FROM youtube_api_keys WHERE status = 'active') = 0 
    THEN '❌ No available YouTube API keys'
    WHEN (SELECT COUNT(*) FROM youtube_channels WHERE active_status = true AND monitoring_status = 'active') > 0 
    AND (SELECT COUNT(*) FROM youtube_api_keys WHERE status = 'active') > 0 
    THEN '✅ System appears ready for monitoring'
    ELSE '⚠️ Mixed issues detected'
  END as overall_status,
  (SELECT COUNT(*) FROM youtube_channels WHERE active_status = true) as active_channels,
  (SELECT COUNT(*) FROM youtube_channels WHERE active_status = true AND monitoring_status = 'active') as monitoring_active,
  (SELECT COUNT(*) FROM youtube_api_keys WHERE status = 'active') as available_api_keys;

-- =============================================================================
-- STEP 8: RECOMMENDATIONS
-- =============================================================================

SELECT 'RECOMMENDATIONS:' as info,
  CASE 
    WHEN (SELECT COUNT(*) FROM youtube_channels WHERE active_status = true) = 0 
    THEN 'Add active YouTube channels to the system'
    ELSE 'Channels are available'
  END as recommendation_1,
  CASE 
    WHEN (SELECT COUNT(*) FROM youtube_channels WHERE active_status = true AND monitoring_status != 'active') > 0
    THEN 'Reset monitoring status for stuck channels'
    ELSE 'All channels have proper monitoring status'
  END as recommendation_2,
  CASE 
    WHEN NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'youtube-monitoring-schedule')
    THEN 'Set up cron job for automatic monitoring'
    ELSE 'Cron job is configured'
  END as recommendation_3;
