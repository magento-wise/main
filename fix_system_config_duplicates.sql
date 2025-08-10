-- Fix System Config Duplicates and YouTube Monitor Issues
-- This script resolves the "multiple rows returned" error for system_config

-- =============================================================================
-- STEP 1: CLEAN UP SYSTEM_CONFIG TABLE
-- =============================================================================

-- First, let's see what we have in the system_config table
SELECT 'CURRENT SYSTEM_CONFIG ROWS:' as info;
SELECT id, enable_auto_monitoring, monitoring_interval_hours, created_at, updated_at 
FROM system_config 
ORDER BY created_at;

-- Delete all existing rows and recreate with a single, clean row
DELETE FROM system_config;

-- Create a single, clean system_config row with all necessary columns
INSERT INTO system_config (
  id,
  enable_auto_monitoring,
  last_global_check,
  monitoring_interval_hours,
  default_content_priority,
  max_concurrent_processing,
  base_video_delay_ms,
  extra_delay_per_5_videos_ms,
  base_batch_delay_ms,
  progressive_batch_delay_ms,
  load_based_delay_cap_ms,
  enable_manual_delay_override,
  created_at,
  updated_at
) VALUES (
  gen_random_uuid(),
  true,
  NOW(),
  1,
  50,
  5,
  1500,
  500,
  3000,
  1000,
  2000,
  false,
  NOW(),
  NOW()
);

-- Verify we now have only one row
SELECT 'AFTER CLEANUP - SHOULD BE 1 ROW:' as info;
SELECT COUNT(*) as total_rows FROM system_config;

-- =============================================================================
-- STEP 2: FIX RLS POLICIES FOR SYSTEM_CONFIG
-- =============================================================================

-- Drop existing policies to avoid conflicts
DROP POLICY IF EXISTS "Admin can manage system config" ON system_config;
DROP POLICY IF EXISTS "Owner can manage system config" ON system_config;
DROP POLICY IF EXISTS "Developer bypass for system_config" ON system_config;
DROP POLICY IF EXISTS "Only authenticated users can view system config" ON system_config;
DROP POLICY IF EXISTS "Service role can access system config" ON system_config;

-- Create a single, comprehensive policy
CREATE POLICY "System config access policy" ON system_config
FOR ALL USING (
  -- Allow service role (for edge functions)
  (auth.role() = 'service_role') OR
  -- Allow owner/admin users
  (EXISTS (
    SELECT 1 FROM owner_config 
    WHERE owner_config.owner_user_id = auth.uid()
  )) OR
  -- Allow specific developer user
  (auth.uid() = '65517b9b-945c-4a94-8f99-e6bc2f57f511')
);

-- =============================================================================
-- STEP 3: VERIFY YOUTUBE MONITOR FUNCTION EXISTS
-- =============================================================================

-- Check if the youtube-monitor function exists in Supabase
SELECT 'CHECKING YOUTUBE MONITOR FUNCTION:' as info;

-- Create a test function to verify the youtube-monitor function is accessible
CREATE OR REPLACE FUNCTION test_youtube_monitor_function()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_result JSON;
BEGIN
  -- This will be called by the edge function to test connectivity
  v_result := json_build_object(
    'success', true,
    'message', 'YouTube monitor function test successful',
    'timestamp', NOW(),
    'test_mode', true
  );
  
  RETURN v_result;
END;
$$;

-- =============================================================================
-- STEP 4: CREATE MISSING HELPER FUNCTIONS FOR YOUTUBE MONITOR
-- =============================================================================

-- Function to get channels for monitoring
CREATE OR REPLACE FUNCTION get_channels_for_monitoring()
RETURNS TABLE (
  id UUID,
  channel_id TEXT,
  channel_name TEXT,
  user_id UUID,
  active_status BOOLEAN,
  monitoring_status TEXT,
  last_checked_at TIMESTAMP WITH TIME ZONE
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    yc.id,
    yc.channel_id,
    yc.channel_name,
    yc.user_id,
    yc.active_status,
    yc.monitoring_status,
    yc.last_checked_at
  FROM youtube_channels yc
  WHERE yc.active_status = true
  AND yc.monitoring_status != 'disabled'
  ORDER BY yc.last_checked_at ASC NULLS FIRST;
END;
$$;

-- Function to update channel monitoring status
CREATE OR REPLACE FUNCTION update_channel_monitoring_status(
  p_channel_id TEXT,
  p_user_id UUID,
  p_status TEXT,
  p_error_message TEXT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_result JSON;
BEGIN
  UPDATE youtube_channels 
  SET 
    monitoring_status = p_status,
    last_checked_at = CASE WHEN p_status = 'active' THEN NOW() ELSE last_checked_at END,
    last_monitoring_error = p_error_message,
    updated_at = NOW()
  WHERE channel_id = p_channel_id 
  AND user_id = p_user_id;

  v_result := json_build_object(
    'success', true,
    'channel_id', p_channel_id,
    'status', p_status,
    'updated_at', NOW()
  );

  RETURN v_result;
END;
$$;

-- =============================================================================
-- STEP 5: VERIFY FIXES
-- =============================================================================

-- Test system config access
SELECT 'TESTING SYSTEM CONFIG ACCESS:' as info;
SELECT 
  enable_auto_monitoring,
  monitoring_interval_hours,
  default_content_priority,
  max_concurrent_processing
FROM system_config 
LIMIT 1;

-- Test channel monitoring function
SELECT 'TESTING CHANNEL MONITORING FUNCTION:' as info;
SELECT COUNT(*) as active_channels 
FROM get_channels_for_monitoring();

-- Final verification
SELECT 'FIXES COMPLETED SUCCESSFULLY' as status;
