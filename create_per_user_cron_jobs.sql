-- Create Per-User Cron Jobs for YouTube Monitoring
-- This script creates individual cron jobs for each user based on their billing plan

-- =============================================================================
-- STEP 1: DROP THE GENERAL CRON JOB
-- =============================================================================

-- Remove the general cron job that conflicts with user plans
SELECT cron.unschedule('youtube-monitoring-schedule');

-- =============================================================================
-- STEP 2: CREATE HELPER FUNCTION FOR PER-USER MONITORING
-- =============================================================================

CREATE OR REPLACE FUNCTION trigger_user_youtube_monitoring(p_user_id UUID)
RETURNS VOID AS $$
BEGIN
  -- Call the schedule-youtube-monitor function for this specific user
  PERFORM net.http_post(
    url:='https://vlqrmcmgcspcpwubvhwi.supabase.co/functions/v1/schedule-youtube-monitor',
    headers:='{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZscXJtY21nY3NwY3B3dWJ2aHdpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k"}'::jsonb,
    body:=json_build_object(
      'scheduled', true,
      'trigger', 'user_cron',
      'user_id', p_user_id
    )::jsonb
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================================================
-- STEP 3: CREATE PER-USER CRON JOBS
-- =============================================================================

-- Function to create cron jobs for all users
CREATE OR REPLACE FUNCTION create_user_cron_jobs()
RETURNS TABLE(user_id UUID, cron_job_name TEXT, schedule TEXT, status TEXT) AS $$
DECLARE
  user_record RECORD;
  cron_schedule TEXT;
  job_name TEXT;
  scan_frequency INTEGER;
BEGIN
  -- Loop through all customers with their plan settings
  FOR user_record IN 
    SELECT 
      c.user_id,
      c.id as customer_id,
      COALESCE(upo.scan_frequency_override, bp.scan_frequency_minutes, 360) as scan_frequency_minutes
    FROM customers c
    LEFT JOIN billing_plans bp ON c.plan_id = bp.id
    LEFT JOIN user_plan_overrides upo ON c.user_id = upo.user_id
    WHERE c.user_id IS NOT NULL
  LOOP
    -- Convert scan frequency to cron schedule
    scan_frequency := user_record.scan_frequency_minutes;
    
    -- Create cron schedule based on frequency
    IF scan_frequency >= 1440 THEN -- 24+ hours
      cron_schedule := '0 0 * * *'; -- Daily at midnight
    ELSIF scan_frequency >= 720 THEN -- 12+ hours
      cron_schedule := '0 */12 * * *'; -- Every 12 hours
    ELSIF scan_frequency >= 360 THEN -- 6+ hours
      cron_schedule := '0 */6 * * *'; -- Every 6 hours
    ELSIF scan_frequency >= 120 THEN -- 2+ hours
      cron_schedule := '0 */2 * * *'; -- Every 2 hours
    ELSIF scan_frequency >= 60 THEN -- 1+ hour
      cron_schedule := '0 * * * *'; -- Every hour
    ELSE -- Less than 1 hour
      cron_schedule := '*/30 * * * *'; -- Every 30 minutes
    END IF;
    
    -- Create unique job name for this user
    job_name := 'youtube-monitor-user-' || user_record.user_id::TEXT;
    
    -- Drop existing job if it exists
    PERFORM cron.unschedule(job_name);
    
    -- Create new cron job for this user
    PERFORM cron.schedule(
      job_name,
      cron_schedule,
      format('SELECT trigger_user_youtube_monitoring(''%s''::UUID);', user_record.user_id)
    );
    
    -- Return result
    user_id := user_record.user_id;
    cron_job_name := job_name;
    schedule := cron_schedule;
    status := 'Created';
    
    RETURN NEXT;
  END LOOP;
  
  RETURN;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================================================
-- STEP 4: EXECUTE THE FUNCTION TO CREATE ALL USER CRON JOBS
-- =============================================================================

SELECT * FROM create_user_cron_jobs();

-- =============================================================================
-- STEP 5: VERIFY THE CRON JOBS WERE CREATED
-- =============================================================================

SELECT
  'CRON_JOBS_CREATED' as check_name,
  COUNT(*) as total_cron_jobs,
  COUNT(CASE WHEN active = true THEN 1 END) as active_jobs,
  COUNT(CASE WHEN jobname LIKE 'youtube-monitor-user-%' THEN 1 END) as user_specific_jobs
FROM cron.job 
WHERE jobname LIKE 'youtube-monitor-user-%';

-- =============================================================================
-- STEP 6: SHOW DETAILS OF CREATED JOBS
-- =============================================================================

SELECT
  'USER_CRON_DETAILS' as info,
  jobname,
  active,
  schedule,
  CASE 
    WHEN schedule = '0 0 * * *' THEN 'Daily at midnight'
    WHEN schedule = '0 */12 * * *' THEN 'Every 12 hours'
    WHEN schedule = '0 */6 * * *' THEN 'Every 6 hours'
    WHEN schedule = '0 */2 * * *' THEN 'Every 2 hours'
    WHEN schedule = '0 * * * *' THEN 'Every hour'
    WHEN schedule = '*/30 * * * *' THEN 'Every 30 minutes'
    ELSE 'Custom schedule'
  END as schedule_description
FROM cron.job 
WHERE jobname LIKE 'youtube-monitor-user-%'
ORDER BY jobname;

-- =============================================================================
-- STEP 7: UPDATE SCHEDULE-YOUTUBE-MONITOR TO HANDLE USER-SPECIFIC CALLS
-- =============================================================================

-- Note: The schedule-youtube-monitor function needs to be updated to handle user_id parameter
-- This will be done in a separate migration file

-- =============================================================================
-- STEP 8: CLEANUP OLD GENERAL CRON JOB
-- =============================================================================

-- Verify the old general cron job is gone
SELECT
  'GENERAL_CRON_STATUS' as check_name,
  CASE 
    WHEN EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'youtube-monitoring-schedule') 
    THEN 'General cron job still exists - needs manual removal'
    ELSE 'General cron job successfully removed'
  END as status;
