-- Test YouTube Monitor Edge Function
-- This script tests if the youtube-monitor function is accessible and working

-- =============================================================================
-- STEP 1: TEST BASIC FUNCTION ACCESS
-- =============================================================================

-- Test if we can call the function with a simple test request
SELECT 'TESTING YOUTUBE MONITOR FUNCTION ACCESS:' as info;

-- This will test if the function exists and is reachable
-- Note: This is a database-level test, the actual HTTP call will be made from the frontend

-- =============================================================================
-- STEP 2: VERIFY REQUIRED TABLES AND DATA
-- =============================================================================

-- Check if youtube_channels table exists and has data
SELECT 'CHECKING YOUTUBE_CHANNELS TABLE:' as info;
SELECT 
  COUNT(*) as total_channels,
  COUNT(CASE WHEN active_status = true THEN 1 END) as active_channels,
  COUNT(CASE WHEN monitoring_status = 'active' THEN 1 END) as monitoring_channels
FROM youtube_channels;

-- Check if we have any channels that need monitoring
SELECT 'CHANNELS THAT NEED MONITORING:' as info;
SELECT 
  channel_id,
  channel_name,
  user_id,
  active_status,
  monitoring_status,
  last_checked_at
FROM youtube_channels 
WHERE active_status = true 
AND monitoring_status != 'disabled'
ORDER BY last_checked_at ASC NULLS FIRST
LIMIT 5;

-- =============================================================================
-- STEP 3: VERIFY API KEYS ARE AVAILABLE
-- =============================================================================

-- Check if YouTube API keys are available
SELECT 'CHECKING YOUTUBE API KEYS:' as info;
SELECT 
  COUNT(*) as total_keys,
  COUNT(CASE WHEN is_active = true THEN 1 END) as active_keys,
  COUNT(CASE WHEN quota_remaining > 0 THEN 1 END) as keys_with_quota
FROM youtube_api_keys;

-- Show active API keys (without exposing the actual keys)
SELECT 'ACTIVE API KEYS:' as info;
SELECT 
  id,
  key_name,
  is_active,
  quota_remaining,
  last_used_at,
  created_at
FROM youtube_api_keys 
WHERE is_active = true 
ORDER BY quota_remaining DESC;

-- =============================================================================
-- STEP 4: VERIFY SYSTEM CONFIG IS WORKING
-- =============================================================================

-- Test system config access (this was causing the multiple rows error)
SELECT 'TESTING SYSTEM CONFIG (SHOULD RETURN 1 ROW):' as info;
SELECT 
  id,
  enable_auto_monitoring,
  monitoring_interval_hours,
  default_content_priority,
  max_concurrent_processing
FROM system_config 
LIMIT 1;

-- =============================================================================
-- STEP 5: CREATE A SIMPLE TEST FUNCTION
-- =============================================================================

-- Create a simple test function that can be called from the frontend
CREATE OR REPLACE FUNCTION test_youtube_monitor_connectivity()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_result JSON;
  v_channel_count INTEGER;
  v_api_key_count INTEGER;
  v_system_config_count INTEGER;
BEGIN
  -- Count active channels
  SELECT COUNT(*) INTO v_channel_count
  FROM youtube_channels 
  WHERE active_status = true;
  
  -- Count active API keys
  SELECT COUNT(*) INTO v_api_key_count
  FROM youtube_api_keys 
  WHERE is_active = true;
  
  -- Count system config rows (should be 1)
  SELECT COUNT(*) INTO v_system_config_count
  FROM system_config;
  
  v_result := json_build_object(
    'success', true,
    'timestamp', NOW(),
    'system_status', 'healthy',
    'active_channels', v_channel_count,
    'active_api_keys', v_api_key_count,
    'system_config_rows', v_system_config_count,
    'recommendations', CASE 
      WHEN v_channel_count = 0 THEN 'No active channels to monitor'
      WHEN v_api_key_count = 0 THEN 'No active API keys available'
      WHEN v_system_config_count != 1 THEN 'System config has multiple rows - needs cleanup'
      ELSE 'System ready for YouTube monitoring'
    END
  );
  
  RETURN v_result;
END;
$$;

-- Test the connectivity function
SELECT 'TESTING CONNECTIVITY FUNCTION:' as info;
SELECT test_youtube_monitor_connectivity();

-- =============================================================================
-- STEP 6: FINAL STATUS REPORT
-- =============================================================================

SELECT 'YOUTUBE MONITOR SYSTEM STATUS:' as info;
SELECT 
  'System Config' as component,
  CASE WHEN COUNT(*) = 1 THEN '✅ OK' ELSE '❌ MULTIPLE ROWS' END as status,
  COUNT(*) as count
FROM system_config
UNION ALL
SELECT 
  'Active Channels' as component,
  CASE WHEN COUNT(*) > 0 THEN '✅ OK' ELSE '⚠️ NO CHANNELS' END as status,
  COUNT(*) as count
FROM youtube_channels 
WHERE active_status = true
UNION ALL
SELECT 
  'Active API Keys' as component,
  CASE WHEN COUNT(*) > 0 THEN '✅ OK' ELSE '❌ NO KEYS' END as status,
  COUNT(*) as count
FROM youtube_api_keys 
WHERE is_active = true;
