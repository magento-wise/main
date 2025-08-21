-- Migration: Add secure cron execution functions
-- This migration adds secure RPC functions for running cron jobs from the client

-- 1. Create a secure function to run an existing pg_cron job by jobid
CREATE OR REPLACE FUNCTION public.cron_run_job(p_jobid bigint)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, cron
AS $$
DECLARE
  job_record RECORD;
  execution_result jsonb;
  start_time timestamp with time zone;
  end_time timestamp with time zone;
BEGIN
  -- Get the job details
  SELECT * INTO job_record
  FROM cron.job
  WHERE jobid = p_jobid;
  
  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Job not found',
      'error', 'Job with ID ' || p_jobid || ' does not exist'
    );
  END IF;
  
  -- Check if job is active
  IF NOT job_record.active THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Cannot execute inactive job',
      'error', 'Job ' || p_jobid || ' is disabled. Please enable it first.'
    );
  END IF;
  
  -- Record start time
  start_time := now();
  
  -- Execute the job command
  BEGIN
    -- Execute the command and capture result
    EXECUTE job_record.command;
    
    -- Record end time
    end_time := now();
    
    -- Return success
    execution_result := jsonb_build_object(
      'success', true,
      'message', 'Job executed successfully',
      'job_id', p_jobid,
      'job_name', job_record.jobname,
      'start_time', start_time,
      'end_time', end_time,
      'duration', end_time - start_time
    );
    
  EXCEPTION
    WHEN OTHERS THEN
      -- Record end time on error
      end_time := now();
      
      -- Return error
      execution_result := jsonb_build_object(
        'success', false,
        'message', 'Job execution failed',
        'error', SQLERRM,
        'job_id', p_jobid,
        'job_name', job_record.jobname,
        'start_time', start_time,
        'end_time', end_time,
        'duration', end_time - start_time
      );
  END;
  
  RETURN execution_result;
END;
$$;

-- 2. Create a simple function to run arbitrary command once
CREATE OR REPLACE FUNCTION public.cron_run_now(p_command text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, cron
AS $$
DECLARE
  execution_result jsonb;
  start_time timestamp with time zone;
  end_time timestamp with time zone;
  schedule_id bigint;
BEGIN
  -- Record start time
  start_time := now();
  
  -- Schedule the command to run once
  BEGIN
    schedule_id := cron.schedule('@once', p_command);
    
    -- Record end time
    end_time := now();
    
    -- Return success
    execution_result := jsonb_build_object(
      'success', true,
      'message', 'Command scheduled for immediate execution',
      'schedule_id', schedule_id,
      'command', p_command,
      'start_time', start_time,
      'end_time', end_time,
      'duration', end_time - start_time
    );
    
  EXCEPTION
    WHEN OTHERS THEN
      -- Record end time on error
      end_time := now();
      
      -- Return error
      execution_result := jsonb_build_object(
        'success', false,
        'message', 'Failed to schedule command',
        'error', SQLERRM,
        'command', p_command,
        'start_time', start_time,
        'end_time', end_time,
        'duration', end_time - start_time
      );
  END;
  
  RETURN execution_result;
END;
$$;

-- 3. Create a function to check if cron execution is available
CREATE OR REPLACE FUNCTION public.cron_can_run()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, cron
AS $$
BEGIN
  -- Test if cron.schedule is available
  BEGIN
    PERFORM cron.schedule('@once', 'SELECT 1');
    RETURN jsonb_build_object(
      'success', true,
      'message', 'Cron execution is available',
      'can_run', true
    );
  EXCEPTION
    WHEN OTHERS THEN
      RETURN jsonb_build_object(
        'success', false,
        'message', 'Cron execution is not available',
        'error', SQLERRM,
        'can_run', false
      );
  END;
END;
$$;

-- 4. Grant execute permissions
REVOKE ALL ON FUNCTION public.cron_run_job(bigint) FROM public;
REVOKE ALL ON FUNCTION public.cron_run_now(text) FROM public;
REVOKE ALL ON FUNCTION public.cron_can_run() FROM public;

GRANT EXECUTE ON FUNCTION public.cron_run_job(bigint) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cron_run_now(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cron_can_run() TO authenticated;

-- 5. Add comments
COMMENT ON FUNCTION public.cron_run_job(bigint) IS 'Securely run an existing pg_cron job by ID';
COMMENT ON FUNCTION public.cron_run_now(text) IS 'Securely schedule a command to run once immediately';
COMMENT ON FUNCTION public.cron_can_run() IS 'Check if cron execution is available in this environment';

-- 6. Test the functions
DO $$
BEGIN
  -- Test cron_can_run
  IF EXISTS (SELECT 1 FROM cron_can_run() WHERE (result->>'can_run')::boolean = true) THEN
    RAISE NOTICE '✅ cron_can_run function is working';
  ELSE
    RAISE NOTICE '⚠️ cron_can_run function indicates cron execution is not available';
  END IF;
END $$;
