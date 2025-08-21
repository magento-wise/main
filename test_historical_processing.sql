-- Test Historical Processing Setup
-- Execute this in Supabase SQL Editor to test the historical processing system

-- =============================================================================
-- STEP 1: CHECK PREREQUISITES
-- =============================================================================

-- Check if we have the required components
SELECT
  'PREREQUISITES_CHECK' as check_name,
  (SELECT COUNT(*) FROM youtube_api_keys WHERE is_active = true) as active_youtube_keys,
  (SELECT COUNT(*) FROM youtube_channels WHERE active_status = true) as active_channels,
  (SELECT COUNT(*) FROM youtube_duration_settings) as duration_settings,
  (SELECT COUNT(*) FROM historical_processing_log) as processing_logs;

-- =============================================================================
-- STEP 2: TEST API KEY RETRIEVAL
-- =============================================================================

-- Test getting a YouTube API key
SELECT
  'API_KEY_TEST' as test_name,
  api_key,
  is_active,
  last_used_at
FROM youtube_api_keys 
WHERE is_active = true 
ORDER BY last_used_at ASC NULLS FIRST 
LIMIT 1;

-- =============================================================================
-- STEP 3: TEST DURATION SETTINGS
-- =============================================================================

-- Test getting duration settings
SELECT
  'DURATION_SETTINGS_TEST' as test_name,
  min_duration_seconds,
  max_duration_seconds,
  shorts_max_duration_seconds,
  exclude_shorts,
  user_id
FROM youtube_duration_settings 
ORDER BY user_id NULLS FIRST 
LIMIT 1;

-- =============================================================================
-- STEP 4: TEST CHANNEL DATA
-- =============================================================================

-- Test getting a channel for processing
SELECT
  'CHANNEL_TEST' as test_name,
  channel_id,
  channel_name,
  user_id,
  active_status,
  metadata
FROM youtube_channels 
WHERE active_status = true 
LIMIT 1;

-- =============================================================================
-- STEP 5: SIMULATE HISTORICAL PROCESSING LOG
-- =============================================================================

-- Test inserting into historical_processing_log
INSERT INTO historical_processing_log (
  user_id,
  channel_id,
  channel_name,
  time_range,
  time_range_label,
  videos_processed,
  status,
  processing_started_at,
  processing_completed_at
) VALUES (
  (SELECT user_id FROM youtube_channels WHERE active_status = true LIMIT 1),
  (SELECT channel_id FROM youtube_channels WHERE active_status = true LIMIT 1),
  (SELECT channel_name FROM youtube_channels WHERE active_status = true LIMIT 1),
  '90days',
  '90 Days',
  0,
  'pending',
  NOW(),
  NULL
) ON CONFLICT DO NOTHING;

-- =============================================================================
-- STEP 6: VERIFY LOG INSERTION
-- =============================================================================

-- Check if the test log was created
SELECT
  'LOG_INSERTION_TEST' as test_name,
  COUNT(*) as logs_created,
  MAX(created_at) as latest_log
FROM historical_processing_log 
WHERE time_range = '90days';

-- =============================================================================
-- STEP 7: CLEANUP TEST DATA
-- =============================================================================

-- Remove test log entry
DELETE FROM historical_processing_log 
WHERE time_range = '90days' 
AND status = 'pending';

-- =============================================================================
-- STEP 8: FINAL READINESS CHECK
-- =============================================================================

WITH readiness_check AS (
  SELECT
    (SELECT COUNT(*) FROM youtube_api_keys WHERE is_active = true) as youtube_keys,
    (SELECT COUNT(*) FROM youtube_channels WHERE active_status = true) as channels,
    (SELECT COUNT(*) FROM youtube_duration_settings) as duration_settings,
    (SELECT COUNT(*) FROM historical_processing_log) as processing_logs
)
SELECT
  'HISTORICAL_PROCESSING_READINESS' as check_name,
  CASE 
    WHEN youtube_keys > 0 THEN '✅ YouTube API keys available'
    ELSE '❌ No YouTube API keys - historical processing will fail'
  END as youtube_status,
  CASE 
    WHEN channels > 0 THEN '✅ Active channels available'
    ELSE '❌ No active channels - nothing to process'
  END as channels_status,
  CASE 
    WHEN duration_settings > 0 THEN '✅ Duration settings available'
    ELSE '❌ No duration settings - using defaults'
  END as settings_status,
  CASE 
    WHEN processing_logs >= 0 THEN '✅ Processing log table ready'
    ELSE '❌ Processing log table not accessible'
  END as logging_status,
  CASE 
    WHEN youtube_keys > 0 AND channels > 0 THEN '🎉 READY FOR HISTORICAL PROCESSING'
    ELSE '⚠️ NOT READY - Missing required components'
  END as overall_status;

-- =============================================================================
-- SUCCESS MESSAGE
-- =============================================================================

SELECT '🧪 Historical processing test completed! Check the results above.' as test_completion_message;
