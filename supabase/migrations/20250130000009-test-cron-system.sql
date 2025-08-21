-- Test cron system functionality
-- This migration creates test functions to verify cron system is working

-- Create a test function to verify cron system is accessible
CREATE OR REPLACE FUNCTION public.test_cron_system()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  job_count integer;
  test_job_id bigint;
  result jsonb;
BEGIN
  -- Test 1: Check if we can access cron.job
  BEGIN
    SELECT COUNT(*) INTO job_count FROM cron.job;
  EXCEPTION
    WHEN OTHERS THEN
      RETURN jsonb_build_object(
        'status', 'error',
        'message', 'Cannot access cron.job table: ' || SQLERRM,
        'job_count', 0
      );
  END;
  
  -- Test 2: Try to create a test job
  BEGIN
    SELECT cron.schedule(
      'test-job-' || extract(epoch from now())::text,
      '0 0 1 1 *', -- Once a year on January 1st
      'SELECT 1;'
    ) INTO test_job_id;
  EXCEPTION
    WHEN OTHERS THEN
      RETURN jsonb_build_object(
        'status', 'partial_success',
        'message', 'Can read cron jobs but cannot create: ' || SQLERRM,
        'job_count', job_count,
        'test_job_id', NULL
      );
  END;
  
  -- Test 3: Clean up test job
  IF test_job_id IS NOT NULL THEN
    BEGIN
      PERFORM cron.unschedule(test_job_id);
    EXCEPTION
      WHEN OTHERS THEN
        -- Ignore cleanup errors
        NULL;
    END;
  END IF;
  
  -- Return success result
  RETURN jsonb_build_object(
    'status', 'success',
    'message', 'Cron system is working properly',
    'job_count', job_count,
    'test_job_id', test_job_id,
    'tested_at', NOW()
  );
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION public.test_cron_system() TO authenticated;

-- Create a function to get basic cron job info (simplified)
CREATE OR REPLACE FUNCTION public.get_basic_cron_info()
RETURNS TABLE(
  jobid bigint,
  jobname text,
  schedule text,
  active boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  -- Try to get basic info from cron.job
  BEGIN
    RETURN QUERY
    SELECT 
      j.jobid,
      j.jobname,
      j.schedule,
      j.active
    FROM cron.job j
    ORDER BY j.jobid;
  EXCEPTION
    WHEN OTHERS THEN
      -- Return empty result if we can't access
      RETURN QUERY
      SELECT 
        NULL::bigint as jobid,
        NULL::text as jobname,
        NULL::text as schedule,
        NULL::boolean as active
      WHERE FALSE;
  END;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION public.get_basic_cron_info() TO authenticated;

-- Add comments
COMMENT ON FUNCTION public.test_cron_system() IS 'Test function to verify cron system accessibility';
COMMENT ON FUNCTION public.get_basic_cron_info() IS 'Get basic cron job information (safe for Supabase)';
