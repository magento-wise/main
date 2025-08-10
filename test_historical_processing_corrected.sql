-- Test Historical Processing Setup (Corrected)
-- Execute this in Supabase SQL Editor to test the historical processing system

-- =============================================================================
-- STEP 1: CHECK REQUIRED TABLES
-- =============================================================================

SELECT 
  'REQUIRED_TABLES_CHECK' as check_name,
  EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'historical_processing_log') as has_processing_log,
  EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'youtube_duration_settings') as has_duration_settings,
  EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'platform_api_keys') as has_platform_api_keys,
  EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'youtube_api_keys') as has_youtube_api_keys;

-- =============================================================================
-- STEP 2: CHECK REQUIRED FUNCTIONS
-- =============================================================================

SELECT 
  'REQUIRED_FUNCTIONS_CHECK' as check_name,
  EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'get_youtube_api_key') as has_get_api_key,
  EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'get_duration_settings') as has_get_duration_settings,
  EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'update_api_key_usage') as has_update_api_usage,
  EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'parse_duration_to_seconds') as has_parse_duration;

-- =============================================================================
-- STEP 3: CHECK SAMPLE DATA
-- =============================================================================

-- Check if we have any YouTube API keys in platform_api_keys
SELECT 
  'PLATFORM_API_KEYS_CHECK' as check_name,
  COUNT(*) as total_api_keys,
  COUNT(CASE WHEN status = 'active' THEN 1 END) as active_api_keys,
  COUNT(CASE WHEN status = 'disabled' THEN 1 END) as disabled_api_keys
FROM platform_api_keys
WHERE provider = 'youtube';

-- Check if we have any YouTube API keys in legacy table
SELECT 
  'LEGACY_API_KEYS_CHECK' as check_name,
  COUNT(*) as total_api_keys,
  COUNT(CASE WHEN is_active = true THEN 1 END) as active_api_keys,
  COUNT(CASE WHEN is_active = false THEN 1 END) as inactive_api_keys
FROM youtube_api_keys;

-- Check duration settings
SELECT 
  'DURATION_SETTINGS_CHECK' as check_name,
  COUNT(*) as total_settings,
  COUNT(CASE WHEN user_id IS NULL THEN 1 END) as global_settings,
  COUNT(CASE WHEN user_id IS NOT NULL THEN 1 END) as user_specific_settings
FROM youtube_duration_settings;

-- Check historical processing logs
SELECT 
  'PROCESSING_LOGS_CHECK' as check_name,
  COUNT(*) as total_logs,
  COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_logs,
  COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed_logs,
  COUNT(CASE WHEN status = 'processing' THEN 1 END) as processing_logs
FROM historical_processing_log;

-- =============================================================================
-- STEP 4: TEST HELPER FUNCTIONS
-- =============================================================================

-- Test get_youtube_api_key function
SELECT 
  'API_KEY_FUNCTION_TEST' as test_name,
  CASE 
    WHEN get_youtube_api_key() IS NOT NULL THEN 'SUCCESS - API key found'
    ELSE 'WARNING - No API key available'
  END as api_key_test_result;

-- Test get_duration_settings function
SELECT 
  'DURATION_SETTINGS_FUNCTION_TEST' as test_name,
  get_duration_settings() as duration_settings_result;

-- Test parse_duration_to_seconds function
SELECT 
  'DURATION_PARSING_TEST' as test_name,
  parse_duration_to_seconds('PT1H2M3S') as test_1h2m3s,
  parse_duration_to_seconds('PT30S') as test_30s,
  parse_duration_to_seconds('3600') as test_3600s;

-- =============================================================================
-- STEP 5: CHECK SAMPLE CHANNELS
-- =============================================================================

-- Check if we have any channels to test with
SELECT 
  'CHANNELS_CHECK' as check_name,
  COUNT(*) as total_channels,
  COUNT(CASE WHEN active_status = true THEN 1 END) as active_channels,
  COUNT(CASE WHEN active_status = false THEN 1 END) as inactive_channels
FROM youtube_channels;

-- Show sample channels
SELECT 
  'SAMPLE_CHANNELS' as info,
  channel_name,
  channel_id,
  active_status,
  created_at
FROM youtube_channels
ORDER BY created_at DESC
LIMIT 3;

-- =============================================================================
-- STEP 6: DIAGNOSTIC SUMMARY
-- =============================================================================

WITH diagnostic_summary AS (
  SELECT 
    (SELECT COUNT(*) FROM platform_api_keys WHERE provider = 'youtube' AND status = 'active') as active_platform_keys,
    (SELECT COUNT(*) FROM youtube_api_keys WHERE is_active = true) as active_legacy_keys,
    (SELECT COUNT(*) FROM youtube_duration_settings) as duration_settings,
    (SELECT COUNT(*) FROM youtube_channels WHERE active_status = true) as active_channels,
    (SELECT COUNT(*) FROM historical_processing_log WHERE status = 'failed') as failed_processing
)
SELECT 
  'DIAGNOSTIC_SUMMARY' as summary_type,
  CASE 
    WHEN active_platform_keys > 0 OR active_legacy_keys > 0 THEN '✅ API keys available'
    ELSE '❌ No active API keys found'
  END as api_keys_status,
  CASE 
    WHEN duration_settings > 0 THEN '✅ Duration settings configured'
    ELSE '❌ No duration settings found'
  END as duration_settings_status,
  CASE 
    WHEN active_channels > 0 THEN '✅ Active channels available'
    ELSE '❌ No active channels found'
  END as channels_status,
  CASE 
    WHEN failed_processing = 0 THEN '✅ No failed processing logs'
    ELSE '⚠️ ' || failed_processing || ' failed processing attempts'
  END as processing_status
FROM diagnostic_summary;

-- =============================================================================
-- STEP 7: RECOMMENDATIONS
-- =============================================================================

SELECT 
  'RECOMMENDATIONS' as info,
  CASE 
    WHEN (SELECT COUNT(*) FROM platform_api_keys WHERE provider = 'youtube' AND status = 'active') = 0 
      AND (SELECT COUNT(*) FROM youtube_api_keys WHERE is_active = true) = 0
    THEN 'Add YouTube API keys to platform_api_keys or youtube_api_keys table'
    ELSE 'API keys are configured'
  END as recommendation_1,
  CASE 
    WHEN (SELECT COUNT(*) FROM youtube_channels WHERE active_status = true) = 0 
    THEN 'Add active YouTube channels to test historical processing'
    ELSE 'Channels are available for testing'
  END as recommendation_2,
  CASE 
    WHEN (SELECT COUNT(*) FROM historical_processing_log WHERE status = 'failed') > 0 
    THEN 'Check failed processing logs for error details'
    ELSE 'No processing errors detected'
  END as recommendation_3;

-- =============================================================================
-- STEP 8: SUCCESS MESSAGE
-- =============================================================================

SELECT '🔍 Historical processing diagnostic complete!' as status;
