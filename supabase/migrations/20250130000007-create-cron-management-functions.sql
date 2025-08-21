-- Create missing cron management functions for CronService
-- These functions provide a safe interface to manage pg_cron jobs

-- 1. Get cron job history
CREATE OR REPLACE FUNCTION public.get_cron_history(job_id bigint DEFAULT NULL)
RETURNS TABLE(
  runid bigint,
  jobid bigint,
  job_pid integer,
  database text,
  username text,
  command text,
  return_message text,
  start_time timestamp with time zone,
  end_time timestamp with time zone,
  total_runtime interval,
  status text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF job_id IS NOT NULL THEN
    RETURN QUERY
    SELECT 
      jr.runid,
      jr.jobid,
      jr.job_pid,
      jr.database,
      jr.username,
      jr.command,
      jr.return_message,
      jr.start_time,
      jr.end_time,
      jr.total_runtime,
      CASE 
        WHEN jr.return_message = 'succeeded' THEN 'succeeded'
        WHEN jr.return_message IS NULL THEN 'running'
        ELSE 'failed'
      END as status
    FROM cron.job_run_details jr
    WHERE jr.jobid = get_cron_history.job_id
    ORDER BY jr.start_time DESC
    LIMIT 100;
  ELSE
    RETURN QUERY
    SELECT 
      jr.runid,
      jr.jobid,
      jr.job_pid,
      jr.database,
      jr.username,
      jr.command,
      jr.return_message,
      jr.start_time,
      jr.end_time,
      jr.total_runtime,
      CASE 
        WHEN jr.return_message = 'succeeded' THEN 'succeeded'
        WHEN jr.return_message IS NULL THEN 'running'
        ELSE 'failed'
      END as status
    FROM cron.job_run_details jr
    ORDER BY jr.start_time DESC
    LIMIT 100;
  END IF;
END;
$$;

-- 2. Create a new cron job
CREATE OR REPLACE FUNCTION public.create_cron_job(
  schedule text,
  command text,
  database text DEFAULT NULL,
  username text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  job_id bigint;
  result jsonb;
BEGIN
  -- Validate inputs
  IF schedule IS NULL OR schedule = '' THEN
    RAISE EXCEPTION 'Schedule cannot be empty';
  END IF;
  
  IF command IS NULL OR command = '' THEN
    RAISE EXCEPTION 'Command cannot be empty';
  END IF;
  
  -- Create the cron job
  SELECT cron.schedule(
    schedule := create_cron_job.schedule,
    command := create_cron_job.command,
    database := create_cron_job.database,
    username := create_cron_job.username
  ) INTO job_id;
  
  -- Return job details
  SELECT jsonb_build_object(
    'jobid', job_id,
    'schedule', schedule,
    'command', command,
    'database', database,
    'username', username,
    'active', true,
    'created_at', NOW()
  ) INTO result;
  
  RETURN result;
EXCEPTION
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Failed to create cron job: %', SQLERRM;
END;
$$;

-- 3. Toggle cron job (enable/disable)
CREATE OR REPLACE FUNCTION public.toggle_cron_job(job_id bigint)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  current_status boolean;
  new_status boolean;
  result jsonb;
BEGIN
  -- Get current status
  SELECT active INTO current_status
  FROM cron.job
  WHERE jobid = toggle_cron_job.job_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Job with ID % not found', job_id;
  END IF;
  
  -- Toggle status
  new_status := NOT current_status;
  
  -- Update job status
  UPDATE cron.job
  SET active = new_status
  WHERE jobid = toggle_cron_job.job_id;
  
  -- Return result
  SELECT jsonb_build_object(
    'jobid', job_id,
    'previous_status', current_status,
    'new_status', new_status,
    'updated_at', NOW()
  ) INTO result;
  
  RETURN result;
EXCEPTION
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Failed to toggle cron job: %', SQLERRM;
END;
$$;

-- 4. Delete cron job
CREATE OR REPLACE FUNCTION public.delete_cron_job(job_id bigint)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  job_exists boolean;
  result jsonb;
BEGIN
  -- Check if job exists
  SELECT EXISTS(SELECT 1 FROM cron.job WHERE jobid = delete_cron_job.job_id) INTO job_exists;
  
  IF NOT job_exists THEN
    RAISE EXCEPTION 'Job with ID % not found', job_id;
  END IF;
  
  -- Delete the job
  PERFORM cron.unschedule(job_id);
  
  -- Return result
  SELECT jsonb_build_object(
    'jobid', job_id,
    'deleted', true,
    'deleted_at', NOW()
  ) INTO result;
  
  RETURN result;
EXCEPTION
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Failed to delete cron job: %', SQLERRM;
END;
$$;

-- 5. Run cron job manually
CREATE OR REPLACE FUNCTION public.run_cron_job(job_id bigint)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  job_exists boolean;
  job_command text;
  run_id bigint;
  result jsonb;
BEGIN
  -- Check if job exists and get command
  SELECT EXISTS(SELECT 1 FROM cron.job WHERE jobid = run_cron_job.job_id) INTO job_exists;
  
  IF NOT job_exists THEN
    RAISE EXCEPTION 'Job with ID % not found', job_id;
  END IF;
  
  SELECT command INTO job_command
  FROM cron.job
  WHERE jobid = run_cron_job.job_id;
  
  -- Execute the job command
  EXECUTE job_command;
  
  -- Return result
  SELECT jsonb_build_object(
    'jobid', job_id,
    'executed', true,
    'executed_at', NOW(),
    'command', job_command
  ) INTO result;
  
  RETURN result;
EXCEPTION
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Failed to run cron job: %', SQLERRM;
END;
$$;

-- Grant execute permissions to authenticated users
GRANT EXECUTE ON FUNCTION public.get_cron_history(bigint) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_cron_job(text, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.toggle_cron_job(bigint) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_cron_job(bigint) TO authenticated;
GRANT EXECUTE ON FUNCTION public.run_cron_job(bigint) TO authenticated;

-- Add comments for documentation
COMMENT ON FUNCTION public.get_cron_history(bigint) IS 'Get execution history for cron jobs';
COMMENT ON FUNCTION public.create_cron_job(text, text, text, text) IS 'Create a new cron job';
COMMENT ON FUNCTION public.toggle_cron_job(bigint) IS 'Enable or disable a cron job';
COMMENT ON FUNCTION public.delete_cron_job(bigint) IS 'Delete a cron job';
COMMENT ON FUNCTION public.run_cron_job(bigint) IS 'Manually execute a cron job';
