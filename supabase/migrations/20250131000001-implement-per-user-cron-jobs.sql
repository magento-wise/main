-- Implement Per-User Cron Jobs for YouTube Monitoring
-- This migration creates individual cron jobs for each user based on their billing plan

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
    url:='https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/schedule-youtube-monitor',
    headers:='{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0ODkzMzg0OCwiZXhwIjoyMDY0NTA5ODQ4fQ.YjAWntwbSwKy4ooJOUGRiKhiXfAXqLdmCLYHW2Ym4CY"}'::jsonb,
    body:=json_build_object(
      'scheduled', true,
      'trigger', 'user_cron',
      'user_id', p_user_id
    )::jsonb
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================================================
-- STEP 3: CREATE PER-USER CRON JOBS FUNCTION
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
-- STEP 4: CREATE FUNCTION TO ADD CRON JOB FOR NEW USER
-- =============================================================================

-- Function to add cron job when a new user is created
CREATE OR REPLACE FUNCTION add_user_cron_job(p_user_id UUID)
RETURNS TEXT AS $$
DECLARE
  cron_schedule TEXT;
  job_name TEXT;
  scan_frequency INTEGER;
BEGIN
  -- Get user's scan frequency from their plan
  SELECT COALESCE(upo.scan_frequency_override, bp.scan_frequency_minutes, 360)
  INTO scan_frequency
  FROM customers c
  LEFT JOIN billing_plans bp ON c.plan_id = bp.id
  LEFT JOIN user_plan_overrides upo ON c.user_id = upo.user_id
  WHERE c.user_id = p_user_id;
  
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
  job_name := 'youtube-monitor-user-' || p_user_id::TEXT;
  
  -- Drop existing job if it exists
  PERFORM cron.unschedule(job_name);
  
  -- Create new cron job for this user
  PERFORM cron.schedule(
    job_name,
    cron_schedule,
    format('SELECT trigger_user_youtube_monitoring(''%s''::UUID);', p_user_id)
  );
  
  RETURN 'Cron job created for user ' || p_user_id::TEXT || ' with schedule ' || cron_schedule;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================================================
-- STEP 5: CREATE FUNCTION TO REMOVE CRON JOB FOR USER
-- =============================================================================

-- Function to remove cron job when a user is deleted
CREATE OR REPLACE FUNCTION remove_user_cron_job(p_user_id UUID)
RETURNS TEXT AS $$
DECLARE
  job_name TEXT;
BEGIN
  -- Create job name for this user
  job_name := 'youtube-monitor-user-' || p_user_id::TEXT;
  
  -- Remove the cron job
  PERFORM cron.unschedule(job_name);
  
  RETURN 'Cron job removed for user ' || p_user_id::TEXT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================================================
-- STEP 6: CREATE FUNCTION TO UPDATE CRON JOB WHEN PLAN CHANGES
-- =============================================================================

-- Function to update cron job when user's plan or override changes
CREATE OR REPLACE FUNCTION update_user_cron_job(p_user_id UUID)
RETURNS TEXT AS $$
BEGIN
  -- Remove existing job
  PERFORM remove_user_cron_job(p_user_id);
  
  -- Add new job with updated settings
  RETURN add_user_cron_job(p_user_id);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================================================
-- STEP 7: CREATE TRIGGERS TO AUTOMATICALLY MANAGE CRON JOBS
-- =============================================================================

-- Trigger to add cron job when new customer is created
CREATE OR REPLACE FUNCTION handle_new_customer_cron()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.user_id IS NOT NULL THEN
    PERFORM add_user_cron_job(NEW.user_id);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger
DROP TRIGGER IF EXISTS customer_cron_trigger ON customers;
CREATE TRIGGER customer_cron_trigger
  AFTER INSERT ON customers
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_customer_cron();

-- Trigger to update cron job when plan changes
CREATE OR REPLACE FUNCTION handle_plan_change_cron()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.plan_id IS DISTINCT FROM NEW.plan_id AND NEW.user_id IS NOT NULL THEN
    PERFORM update_user_cron_job(NEW.user_id);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger
DROP TRIGGER IF EXISTS plan_change_cron_trigger ON customers;
CREATE TRIGGER plan_change_cron_trigger
  AFTER UPDATE ON customers
  FOR EACH ROW
  EXECUTE FUNCTION handle_plan_change_cron();

-- Trigger to update cron job when user override changes
CREATE OR REPLACE FUNCTION handle_override_change_cron()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.scan_frequency_override IS DISTINCT FROM NEW.scan_frequency_override THEN
    PERFORM update_user_cron_job(NEW.user_id);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger
DROP TRIGGER IF EXISTS override_change_cron_trigger ON user_plan_overrides;
CREATE TRIGGER override_change_cron_trigger
  AFTER INSERT OR UPDATE ON user_plan_overrides
  FOR EACH ROW
  EXECUTE FUNCTION handle_override_change_cron();

-- Trigger to remove cron job when customer is deleted
CREATE OR REPLACE FUNCTION handle_customer_delete_cron()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.user_id IS NOT NULL THEN
    PERFORM remove_user_cron_job(OLD.user_id);
  END IF;
  RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger
DROP TRIGGER IF EXISTS customer_delete_cron_trigger ON customers;
CREATE TRIGGER customer_delete_cron_trigger
  AFTER DELETE ON customers
  FOR EACH ROW
  EXECUTE FUNCTION handle_customer_delete_cron();

-- =============================================================================
-- STEP 8: EXECUTE THE FUNCTION TO CREATE ALL USER CRON JOBS
-- =============================================================================

-- Create cron jobs for all existing users
SELECT * FROM create_user_cron_jobs();

-- =============================================================================
-- STEP 9: VERIFY IMPLEMENTATION
-- =============================================================================

-- Check that cron jobs were created
SELECT
  'PER_USER_CRON_IMPLEMENTATION' as check_name,
  COUNT(*) as total_user_cron_jobs,
  COUNT(CASE WHEN active = true THEN 1 END) as active_user_jobs,
  CASE 
    WHEN EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'youtube-monitoring-schedule') 
    THEN 'General cron job still exists - needs manual removal'
    ELSE 'General cron job successfully removed'
  END as general_cron_status
FROM cron.job 
WHERE jobname LIKE 'youtube-monitor-user-%';
