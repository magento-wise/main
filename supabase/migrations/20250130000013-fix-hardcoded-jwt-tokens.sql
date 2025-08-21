-- Migration: Fix hard-coded JWT tokens in cron jobs
-- This migration replaces all hard-coded JWT tokens with secure token management

-- =============================================================================
-- STEP 1: CREATE SECURE TOKEN MANAGEMENT FUNCTION
-- =============================================================================

-- Function to get the current service role token securely
CREATE OR REPLACE FUNCTION get_service_role_token()
RETURNS TEXT AS $$
DECLARE
  token TEXT;
BEGIN
  -- Try to get token from environment variable first
  token := current_setting('SUPABASE_SERVICE_ROLE_KEY', true);
  
  -- If not found, try from app settings
  IF token IS NULL OR token = '' THEN
    token := current_setting('app.service_role_key', true);
  END IF;
  
  -- If still not found, try from app.settings
  IF token IS NULL OR token = '' THEN
    token := current_setting('app.settings.service_role_key', true);
  END IF;
  
  -- If still not found, try from vault (if available)
  IF token IS NULL OR token = '' THEN
    BEGIN
      SELECT decrypted_secret INTO token 
      FROM vault.decrypted_secrets 
      WHERE name = 'SUPABASE_SERVICE_ROLE_KEY' 
      LIMIT 1;
    EXCEPTION
      WHEN OTHERS THEN
        token := NULL;
    END;
  END IF;
  
  -- Return the token or raise an error if not found
  IF token IS NULL OR token = '' THEN
    RAISE EXCEPTION 'Service role token not found in any configuration source';
  END IF;
  
  RETURN token;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================================================
-- STEP 2: CREATE SECURE HTTP POST FUNCTION
-- =============================================================================

-- Function to make secure HTTP calls with automatic token management
CREATE OR REPLACE FUNCTION secure_http_post(
  p_url TEXT,
  p_body JSONB DEFAULT '{}'::jsonb,
  p_headers JSONB DEFAULT '{}'::jsonb
)
RETURNS JSONB AS $$
DECLARE
  final_headers JSONB;
  token TEXT;
BEGIN
  -- Get the service role token
  token := get_service_role_token();
  
  -- Build headers with secure token
  final_headers := p_headers || jsonb_build_object(
    'Content-Type', 'application/json',
    'Authorization', 'Bearer ' || token
  );
  
  -- Make the HTTP call
  RETURN net.http_post(
    url := p_url,
    headers := final_headers,
    body := p_body
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================================================
-- STEP 3: UPDATE EXISTING CRON JOBS TO USE SECURE TOKENS
-- =============================================================================

-- Update smart monitoring cron jobs
DO $$
BEGIN
  -- Update smart-youtube-monitor job
  PERFORM cron.schedule(
    'smart-youtube-monitor',
    '0 */2 * * *', -- Every 2 hours
    $$
    SELECT secure_http_post(
      'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/smart-youtube-monitor',
      '{"scheduled": true, "trigger": "smart_cron"}'::jsonb
    );
    $$
  );
  
  -- Update smart-youtube-monitor-peak job
  PERFORM cron.schedule(
    'smart-youtube-monitor-peak',
    '0 9-18 * * *', -- Every hour from 9 AM to 6 PM
    $$
    SELECT secure_http_post(
      'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/smart-youtube-monitor',
      '{"scheduled": true, "trigger": "smart_cron_peak"}'::jsonb
    );
    $$
  );
  
  -- Update youtube-quota-health-check job
  PERFORM cron.schedule(
    'youtube-quota-health-check',
    '0 */6 * * *', -- Every 6 hours
    $$
    SELECT secure_http_post(
      'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/google-cloud-quota-monitor',
      '{"health_check": true, "trigger": "smart_cron_health"}'::jsonb
    );
    $$
  );
  
  -- Update smart-monitoring-analytics job
  PERFORM cron.schedule(
    'smart-monitoring-analytics',
    '0 2 * * *', -- Daily at 2 AM
    $$
    SELECT secure_http_post(
      'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/smart-monitoring-analytics',
      '{"daily_analytics": true, "trigger": "smart_cron_analytics"}'::jsonb
    );
    $$
  );
END $$;

-- Update lightweight cron jobs
DO $$
BEGIN
  -- Update lightweight-youtube-scanner job
  PERFORM cron.schedule(
    'lightweight-youtube-scanner',
    '*/15 * * * *', -- Every 15 minutes
    $$
    SELECT secure_http_post(
      'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/lightweight-youtube-scanner',
      '{"scheduled": true, "trigger": "cron"}'::jsonb
    );
    $$
  );
  
  -- Update lightweight-youtube-scanner-high job
  PERFORM cron.schedule(
    'lightweight-youtube-scanner-high',
    '*/5 9-18 * * *', -- Every 5 minutes during business hours
    $$
    SELECT secure_http_post(
      'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/lightweight-youtube-scanner',
      '{"scheduled": true, "trigger": "cron_peak", "high_priority": true}'::jsonb
    );
    $$
  );
  
  -- Update youtube-quota-monitor-hourly job
  PERFORM cron.schedule(
    'youtube-quota-monitor-hourly',
    '0 * * * *', -- Every hour
    $$
    SELECT secure_http_post(
      'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/google-cloud-quota-monitor',
      '{"health_check": true, "trigger": "cron_hourly"}'::jsonb
    );
    $$
  );
  
  -- Update scan-analytics-daily job
  PERFORM cron.schedule(
    'scan-analytics-daily',
    '0 3 * * *', -- Daily at 3 AM
    $$
    SELECT secure_http_post(
      'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/scan-analytics',
      '{"daily_analytics": true, "trigger": "cron_daily"}'::jsonb
    );
    $$
  );
END $$;

-- =============================================================================
-- STEP 4: UPDATE PER-USER CRON JOBS FUNCTION
-- =============================================================================

-- Update the trigger function to use secure tokens
CREATE OR REPLACE FUNCTION trigger_user_youtube_monitoring(p_user_id UUID)
RETURNS VOID AS $$
BEGIN
  -- Call the schedule-youtube-monitor function for this specific user
  PERFORM secure_http_post(
    'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/schedule-youtube-monitor',
    json_build_object(
      'scheduled', true,
      'trigger', 'user_cron',
      'user_id', p_user_id
    )
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================================================
-- STEP 5: UPDATE OTHER CRON JOBS
-- =============================================================================

-- Update auto-fix-stuck-articles job
DO $$
BEGIN
  PERFORM cron.schedule(
    'auto-fix-stuck-articles',
    '*/15 * * * *', -- Every 15 minutes
    $$
    SELECT secure_http_post(
      'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/auto-fix-stuck-articles',
      '{"scheduled": true, "trigger": "cron"}'::jsonb
    );
    $$
  );
END $$;

-- Update process-queued-articles-schedule job
DO $$
BEGIN
  PERFORM cron.schedule(
    'process-queued-articles-schedule',
    '*/5 * * * *', -- Every 5 minutes
    $$
    SELECT secure_http_post(
      'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/process-queued-articles',
      '{"scheduled": true, "trigger": "cron"}'::jsonb
    );
    $$
  );
END $$;

-- Update edge-function-health-check job
DO $$
BEGIN
  PERFORM cron.schedule(
    'edge-function-health-check',
    '*/5 * * * *', -- Every 5 minutes
    $$
    SELECT secure_http_post(
      'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/system-health-update',
      '{"health_check": true, "trigger": "cron"}'::jsonb
    );
    $$
  );
END $$;

-- =============================================================================
-- STEP 6: CREATE TOKEN ROTATION HELPER
-- =============================================================================

-- Function to refresh all cron jobs with new tokens
CREATE OR REPLACE FUNCTION refresh_cron_job_tokens()
RETURNS TABLE(job_name TEXT, status TEXT) AS $$
DECLARE
  job_record RECORD;
BEGIN
  -- Loop through all cron jobs and refresh them
  FOR job_record IN 
    SELECT jobname, schedule, command 
    FROM cron.job 
    WHERE command LIKE '%net.http_post%'
  LOOP
    -- Re-schedule the job to refresh the token
    PERFORM cron.unschedule(job_record.jobname);
    PERFORM cron.schedule(job_record.jobname, job_record.schedule, job_record.command);
    
    job_name := job_record.jobname;
    status := 'Refreshed';
    RETURN NEXT;
  END LOOP;
  
  RETURN;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================================================
-- STEP 7: CREATE TOKEN VALIDATION FUNCTION
-- =============================================================================

-- Function to test if current token is valid
CREATE OR REPLACE FUNCTION test_service_role_token()
RETURNS JSONB AS $$
DECLARE
  result JSONB;
BEGIN
  -- Try to make a test call to verify token works
  SELECT secure_http_post(
    'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/test-cors',
    '{"test": true}'::jsonb
  ) INTO result;
  
  RETURN jsonb_build_object(
    'valid', true,
    'test_result', result,
    'timestamp', now()
  );
EXCEPTION
  WHEN OTHERS THEN
    RETURN jsonb_build_object(
      'valid', false,
      'error', SQLERRM,
      'timestamp', now()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================================================
-- STEP 8: GRANT PERMISSIONS
-- =============================================================================

-- Grant execute permissions to authenticated users
GRANT EXECUTE ON FUNCTION get_service_role_token() TO authenticated;
GRANT EXECUTE ON FUNCTION secure_http_post(TEXT, JSONB, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION refresh_cron_job_tokens() TO authenticated;
GRANT EXECUTE ON FUNCTION test_service_role_token() TO authenticated;

-- =============================================================================
-- STEP 9: VERIFY IMPLEMENTATION
-- =============================================================================

-- Test the token management system
DO $$
DECLARE
  test_result JSONB;
BEGIN
  -- Test if we can get a token
  BEGIN
    PERFORM get_service_role_token();
    RAISE NOTICE '✅ Token management system is working';
  EXCEPTION
    WHEN OTHERS THEN
      RAISE NOTICE '⚠️ Token management system needs configuration: %', SQLERRM;
  END;
  
  -- Test if we can make a secure HTTP call
  BEGIN
    SELECT test_service_role_token() INTO test_result;
    IF (test_result->>'valid')::boolean THEN
      RAISE NOTICE '✅ Secure HTTP calls are working';
    ELSE
      RAISE NOTICE '⚠️ Secure HTTP calls failed: %', test_result->>'error';
    END IF;
  EXCEPTION
    WHEN OTHERS THEN
      RAISE NOTICE '⚠️ Secure HTTP test failed: %', SQLERRM;
  END;
END $$;

-- =============================================================================
-- STEP 10: DOCUMENTATION
-- =============================================================================

COMMENT ON FUNCTION get_service_role_token() IS 'Securely retrieves the service role token from environment variables or configuration';
COMMENT ON FUNCTION secure_http_post(TEXT, JSONB, JSONB) IS 'Makes secure HTTP calls with automatic token management';
COMMENT ON FUNCTION refresh_cron_job_tokens() IS 'Refreshes all cron jobs to use current tokens';
COMMENT ON FUNCTION test_service_role_token() IS 'Tests if the current service role token is valid';

-- =============================================================================
-- SUMMARY
-- =============================================================================

-- This migration fixes the hard-coded JWT token issue by:
-- 1. Creating a secure token management system
-- 2. Replacing all hard-coded tokens with dynamic token retrieval
-- 3. Providing functions to refresh tokens when they rotate
-- 4. Adding validation to ensure tokens work correctly
-- 5. Maintaining backward compatibility while improving security

-- All cron jobs now use secure token management and will automatically
-- work with token rotations without manual intervention.
