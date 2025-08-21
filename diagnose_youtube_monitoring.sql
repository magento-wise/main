-- Diagnose YouTube Channel Monitoring Issues
-- Execute this in Supabase SQL Editor to identify why channels aren't being monitored

-- =============================================================================
-- STEP 1: CHECK CHANNEL STATUS
-- =============================================================================

-- Check all YouTube channels and their monitoring status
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
-- STEP 2: DETAILED CHANNEL ANALYSIS
-- =============================================================================

-- Show detailed channel information
SELECT
  'DETAILED_CHANNEL_ANALYSIS' as info,
  channel_name,
  channel_id,
  user_id,
  active_status,
  monitoring_status,
  last_checked_at,
  last_monitoring_error,
  next_retry_at,
  retry_attempts,
  created_at,
  updated_at
FROM youtube_channels
ORDER BY active_status DESC, last_checked_at ASC NULLS FIRST;

-- =============================================================================
-- STEP 3: CHECK MONITORING SCHEDULER
-- =============================================================================

-- Check if scheduler function exists and is working
SELECT
  'SCHEDULER_CHECK' as check_name,
  EXISTS (SELECT 1 FROM information_schema.routines WHERE routine_name = 'schedule-youtube-monitor') as scheduler_function_exists,
  (SELECT COUNT(*) FROM youtube_channels WHERE active_status = true AND (last_checked_at IS NULL OR last_checked_at < NOW() - INTERVAL '24 hours')) as channels_needing_check;

-- =============================================================================
-- STEP 4: CHECK API KEYS FOR MONITORING
-- =============================================================================

-- Check YouTube API keys availability
SELECT
  'API_KEYS_CHECK' as check_name,
  COUNT(*) as total_youtube_keys,
  COUNT(CASE WHEN status = 'active' THEN 1 END) as active_youtube_keys,
  COUNT(CASE WHEN status != 'active' THEN 1 END) as inactive_youtube_keys,
  COUNT(CASE WHEN daily_quota_used < daily_quota_limit THEN 1 END) as available_keys
FROM youtube_api_keys;

-- =============================================================================
-- STEP 5: CHECK SYSTEM CONFIGURATION
-- =============================================================================

-- Check system monitoring configuration
SELECT
  'SYSTEM_CONFIG_CHECK' as check_name,
  enable_auto_monitoring,
  monitoring_interval_hours,
  default_content_priority,
  max_concurrent_processing
FROM system_config
LIMIT 1;

-- =============================================================================
-- STEP 6: CHECK RECENT MONITORING ACTIVITY
-- =============================================================================

-- Check recent monitoring activity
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
-- STEP 7: CHECK FOR STUCK CHANNELS
-- =============================================================================

-- Identify channels that might be stuck
SELECT
  'STUCK_CHANNELS_CHECK' as check_name,
  channel_name,
  channel_id,
  monitoring_status,
  last_checked_at,
  last_monitoring_error,
  retry_attempts,
  CASE 
    WHEN last_checked_at IS NULL THEN 'Never checked'
    WHEN last_checked_at < NOW() - INTERVAL '7 days' THEN 'Not checked in 7+ days'
    WHEN monitoring_status = 'error' AND retry_attempts > 3 THEN 'Too many retries'
    WHEN monitoring_status = 'error' AND next_retry_at < NOW() THEN 'Retry overdue'
    ELSE 'OK'
  END as issue_type
FROM youtube_channels
WHERE active_status = true
AND (
  last_checked_at IS NULL OR
  last_checked_at < NOW() - INTERVAL '7 days' OR
  (monitoring_status = 'error' AND retry_attempts > 3) OR
  (monitoring_status = 'error' AND next_retry_at < NOW())
);

-- =============================================================================
-- STEP 8: CHECK MONITORING FUNCTION STATUS
-- =============================================================================

-- Check if monitoring functions exist
SELECT
  'FUNCTION_STATUS_CHECK' as check_name,
  EXISTS (SELECT 1 FROM information_schema.routines WHERE routine_name = 'youtube-monitor') as youtube_monitor_exists,
  EXISTS (SELECT 1 FROM information_schema.routines WHERE routine_name = 'schedule-youtube-monitor') as scheduler_exists,
  EXISTS (SELECT 1 FROM information_schema.routines WHERE routine_name = 'enhanced-youtube-monitor') as enhanced_monitor_exists;

-- =============================================================================
-- STEP 9: FIX COMMON ISSUES
-- =============================================================================

-- Reset stuck channels
UPDATE youtube_channels 
SET 
  monitoring_status = 'active',
  last_monitoring_error = NULL,
  next_retry_at = NULL,
  retry_attempts = 0,
  last_checked_at = NULL
WHERE active_status = true 
AND (
  monitoring_status = 'error' OR
  monitoring_status IS NULL OR
  (last_checked_at IS NULL AND created_at < NOW() - INTERVAL '1 hour')
);

-- =============================================================================
-- STEP 10: VERIFY FIXES
-- =============================================================================

-- Check results after fixes
SELECT
  'POST_FIX_VERIFICATION' as check_name,
  COUNT(*) as total_active_channels,
  COUNT(CASE WHEN monitoring_status = 'active' THEN 1 END) as active_monitoring,
  COUNT(CASE WHEN monitoring_status = 'error' THEN 1 END) as error_status,
  COUNT(CASE WHEN last_checked_at IS NULL THEN 1 END) as never_checked
FROM youtube_channels
WHERE active_status = true;

-- =============================================================================
-- STEP 11: MANUAL TRIGGER TEST
-- =============================================================================

-- Show channels ready for manual testing
SELECT
  'MANUAL_TEST_CANDIDATES' as info,
  channel_name,
  channel_id,
  user_id,
  'Ready for manual monitoring test' as test_note
FROM youtube_channels
WHERE active_status = true 
AND monitoring_status = 'active'
ORDER BY last_checked_at ASC NULLS FIRST
LIMIT 5;

-- =============================================================================
-- FINAL DIAGNOSIS
-- =============================================================================

WITH diagnosis_summary AS (
  SELECT
    (SELECT COUNT(*) FROM youtube_channels WHERE active_status = true) as active_channels,
    (SELECT COUNT(*) FROM youtube_channels WHERE active_status = true AND monitoring_status = 'active') as monitoring_active,
    (SELECT COUNT(*) FROM youtube_api_keys WHERE status = 'active') as available_api_keys,
    (SELECT enable_auto_monitoring FROM system_config LIMIT 1) as auto_monitoring_enabled
)
SELECT
  'FINAL_DIAGNOSIS' as summary_type,
  CASE 
    WHEN active_channels = 0 THEN '❌ No active channels found'
    WHEN monitoring_active = 0 THEN '❌ No channels with active monitoring'
    WHEN available_api_keys = 0 THEN '❌ No available YouTube API keys'
    WHEN NOT auto_monitoring_enabled THEN '❌ Auto monitoring is disabled'
    WHEN active_channels > 0 AND monitoring_active > 0 AND available_api_keys > 0 THEN '✅ System appears ready for monitoring'
    ELSE '⚠️ Mixed issues detected'
  END as overall_status,
  active_channels,
  monitoring_active,
  available_api_keys,
  auto_monitoring_enabled;

-- =============================================================================
-- RECOMMENDATIONS
-- =============================================================================

SELECT 'RECOMMENDATIONS:' as info,
  CASE 
    WHEN (SELECT COUNT(*) FROM youtube_channels WHERE active_status = true) = 0 
    THEN 'Add active YouTube channels to the system'
    ELSE 'Channels are available'
  END as recommendation_1,
  CASE 
    WHEN (SELECT COUNT(*) FROM youtube_api_keys WHERE status = 'active') = 0 
    THEN 'Add YouTube API keys to youtube_api_keys table'
    ELSE 'API keys are available'
  END as recommendation_2,
  CASE 
    WHEN NOT (SELECT enable_auto_monitoring FROM system_config LIMIT 1)
    THEN 'Enable auto monitoring in system_config'
    ELSE 'Auto monitoring is enabled'
  END as recommendation_3,
  CASE 
    WHEN (SELECT COUNT(*) FROM youtube_channels WHERE active_status = true AND monitoring_status != 'active') > 0
    THEN 'Reset monitoring status for stuck channels'
    ELSE 'All channels have proper monitoring status'
  END as recommendation_4;
