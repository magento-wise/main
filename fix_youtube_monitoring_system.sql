-- Fix YouTube Monitoring System
-- Execute this in Supabase SQL Editor to fix YouTube channel monitoring

-- =============================================================================
-- STEP 1: CHECK CURRENT STATUS
-- =============================================================================

-- Check current monitoring status
SELECT
  'CURRENT_STATUS' as check_name,
  COUNT(*) as total_channels,
  COUNT(CASE WHEN active_status = true THEN 1 END) as active_channels,
  COUNT(CASE WHEN monitoring_status = 'active' THEN 1 END) as monitoring_active,
  COUNT(CASE WHEN last_checked_at IS NULL THEN 1 END) as never_checked
FROM youtube_channels;

-- =============================================================================
-- STEP 2: RESET STUCK CHANNELS
-- =============================================================================

-- Reset all channels that are stuck or have errors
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
  monitoring_status = 'disabled'
);

-- =============================================================================
-- STEP 3: ENSURE SYSTEM CONFIG EXISTS
-- =============================================================================

-- Create system_config table if it doesn't exist
CREATE TABLE IF NOT EXISTS system_config (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  enable_auto_monitoring BOOLEAN DEFAULT true,
  monitoring_interval_hours INTEGER DEFAULT 6,
  default_content_priority INTEGER DEFAULT 3,
  max_concurrent_processing INTEGER DEFAULT 5,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert default config if none exists
INSERT INTO system_config (
  enable_auto_monitoring,
  monitoring_interval_hours,
  default_content_priority,
  max_concurrent_processing
) VALUES (
  true, 6, 3, 5
) ON CONFLICT DO NOTHING;

-- =============================================================================
-- STEP 4: FIX CRON JOB
-- =============================================================================

-- Drop existing cron job if it exists
SELECT cron.unschedule('youtube-monitoring-schedule');

-- Create new cron job with correct URL
SELECT cron.schedule(
  'youtube-monitoring-schedule',
  '0 */6 * * *', -- Run every 6 hours at minute 0
  $$
  SELECT
    net.http_post(
        url:='https://vlqrmcmgcspcpwubvhwi.supabase.co/functions/v1/schedule-youtube-monitor',
        headers:='{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZscXJtY21nY3NwY3B3dWJ2aHdpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k"}'::jsonb,
        body:='{"scheduled": true, "trigger": "cron"}'::jsonb
    ) as request_id;
  $$
);

-- =============================================================================
-- STEP 5: CREATE MONITORING HELPER FUNCTIONS
-- =============================================================================

-- Function to get channels ready for monitoring
CREATE OR REPLACE FUNCTION get_channels_ready_for_monitoring()
RETURNS TABLE (
  id UUID,
  channel_id TEXT,
  channel_name TEXT,
  user_id UUID,
  active_status BOOLEAN,
  monitoring_status TEXT,
  last_checked_at TIMESTAMP WITH TIME ZONE
) AS $$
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
  AND yc.monitoring_status = 'active'
  AND (
    yc.last_checked_at IS NULL OR
    yc.last_checked_at < NOW() - INTERVAL '6 hours'
  )
  ORDER BY yc.last_checked_at ASC NULLS FIRST;
END;
$$ LANGUAGE plpgsql;

-- Function to update monitoring status
CREATE OR REPLACE FUNCTION update_monitoring_status(
  p_channel_id TEXT,
  p_user_id UUID,
  p_status TEXT,
  p_error_message TEXT DEFAULT NULL
)
RETURNS JSON AS $$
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
$$ LANGUAGE plpgsql;

-- =============================================================================
-- STEP 6: MANUAL TRIGGER FUNCTION
-- =============================================================================

-- Function to manually trigger monitoring for a specific channel
CREATE OR REPLACE FUNCTION trigger_channel_monitoring(p_channel_id TEXT)
RETURNS JSON AS $$
DECLARE
  v_channel_record RECORD;
  v_result JSON;
BEGIN
  -- Get channel details
  SELECT * INTO v_channel_record
  FROM youtube_channels
  WHERE channel_id = p_channel_id
  AND active_status = true;
  
  IF NOT FOUND THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Channel not found or not active'
    );
  END IF;
  
  -- Update status to trigger monitoring
  UPDATE youtube_channels 
  SET 
    monitoring_status = 'active',
    last_checked_at = NULL,
    last_monitoring_error = NULL,
    next_retry_at = NULL,
    retry_attempts = 0,
    updated_at = NOW()
  WHERE channel_id = p_channel_id;
  
  v_result := json_build_object(
    'success', true,
    'channel_id', p_channel_id,
    'channel_name', v_channel_record.channel_name,
    'message', 'Channel monitoring triggered',
    'next_check', 'Within 6 hours via cron job'
  );
  
  RETURN v_result;
END;
$$ LANGUAGE plpgsql;

-- =============================================================================
-- STEP 7: VERIFY FIXES
-- =============================================================================

-- Check results after fixes
SELECT
  'POST_FIX_VERIFICATION' as check_name,
  COUNT(*) as total_channels,
  COUNT(CASE WHEN active_status = true THEN 1 END) as active_channels,
  COUNT(CASE WHEN monitoring_status = 'active' THEN 1 END) as monitoring_active,
  COUNT(CASE WHEN last_checked_at IS NULL THEN 1 END) as never_checked,
  COUNT(CASE WHEN last_checked_at < NOW() - INTERVAL '6 hours' THEN 1 END) as due_for_check
FROM youtube_channels;

-- =============================================================================
-- STEP 8: TEST MANUAL TRIGGER
-- =============================================================================

-- Test manual trigger for first active channel
SELECT 
  'MANUAL_TRIGGER_TEST' as test_name,
  trigger_channel_monitoring(channel_id) as trigger_result
FROM youtube_channels 
WHERE active_status = true 
AND monitoring_status = 'active'
LIMIT 1;

-- =============================================================================
-- STEP 9: CHECK CRON JOB STATUS
-- =============================================================================

-- Check if cron job is scheduled
SELECT
  'CRON_JOB_STATUS' as check_name,
  jobid,
  schedule,
  active
FROM cron.job 
WHERE jobname = 'youtube-monitoring-schedule';

-- =============================================================================
-- FINAL STATUS
-- =============================================================================

WITH final_status AS (
  SELECT
    (SELECT COUNT(*) FROM youtube_channels WHERE active_status = true) as active_channels,
    (SELECT COUNT(*) FROM youtube_channels WHERE active_status = true AND monitoring_status = 'active') as monitoring_active,
    (SELECT COUNT(*) FROM youtube_api_keys WHERE status = 'active') as available_api_keys,
    (SELECT enable_auto_monitoring FROM system_config LIMIT 1) as auto_monitoring_enabled,
    (SELECT COUNT(*) FROM cron.job WHERE jobname = 'youtube-monitoring-schedule') as cron_job_exists
)
SELECT
  'FINAL_STATUS' as summary_type,
  CASE 
    WHEN active_channels = 0 THEN '❌ No active channels'
    WHEN monitoring_active = 0 THEN '❌ No active monitoring'
    WHEN available_api_keys = 0 THEN '❌ No API keys'
    WHEN NOT auto_monitoring_enabled THEN '❌ Auto monitoring disabled'
    WHEN cron_job_exists = 0 THEN '❌ No cron job'
    WHEN active_channels > 0 AND monitoring_active > 0 AND available_api_keys > 0 AND auto_monitoring_enabled AND cron_job_exists > 0 THEN '✅ Monitoring system ready'
    ELSE '⚠️ Partial issues'
  END as overall_status,
  active_channels,
  monitoring_active,
  available_api_keys,
  auto_monitoring_enabled,
  cron_job_exists;

-- =============================================================================
-- SUCCESS MESSAGE
-- =============================================================================

SELECT '🎉 YouTube monitoring system fixed! Channels will be monitored every 6 hours.' as final_message;
