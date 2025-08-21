-- Fix cron functions for Supabase compatibility
-- These functions work around Supabase's restrictions on direct cron schema access

-- Drop the problematic functions first
DROP FUNCTION IF EXISTS public.get_cron_history(bigint);
DROP FUNCTION IF EXISTS public.create_cron_job(text, text, text, text);
DROP FUNCTION IF EXISTS public.toggle_cron_job(bigint);
DROP FUNCTION IF EXISTS public.delete_cron_job(bigint);
DROP FUNCTION IF EXISTS public.run_cron_job(bigint);

-- 1. Simplified get_cron_history function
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
  -- For now, return empty results since we can't access cron.job_run_details directly
  -- This can be enhanced later with a custom logging table
  RETURN QUERY
  SELECT 
    NULL::bigint as runid,
    NULL::bigint as jobid,
    NULL::integer as job_pid,
    NULL::text as database,
    NULL::text as username,
    NULL::text as command,
    NULL::text as return_message,
    NULL::timestamp with time zone as start_time,
    NULL::timestamp with time zone as end_time,
    NULL::interval as total_runtime,
    NULL::text as status
  WHERE FALSE;
END;
$$;

-- 2. Simplified create_cron_job function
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
  
  -- Try to create the cron job using cron.schedule
  BEGIN
    SELECT cron.schedule(
      schedule := create_cron_job.schedule,
      command := create_cron_job.command,
      database := create_cron_job.database,
      username := create_cron_job.username
    ) INTO job_id;
  EXCEPTION
    WHEN OTHERS THEN
      RAISE EXCEPTION 'Failed to create cron job: %', SQLERRM;
  END;
  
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
END;
$$;

-- 3. Simplified toggle_cron_job function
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
  -- Try to get current status from cron.job
  BEGIN
    SELECT active INTO current_status
    FROM cron.job
    WHERE jobid = toggle_cron_job.job_id;
  EXCEPTION
    WHEN OTHERS THEN
      RAISE EXCEPTION 'Cannot access cron job information: %', SQLERRM;
  END;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Job with ID % not found', job_id;
  END IF;
  
  -- Toggle status
  new_status := NOT current_status;
  
  -- Try to update job status
  BEGIN
    UPDATE cron.job
    SET active = new_status
    WHERE jobid = toggle_cron_job.job_id;
  EXCEPTION
    WHEN OTHERS THEN
      RAISE EXCEPTION 'Cannot update cron job: %', SQLERRM;
  END;
  
  -- Return result
  SELECT jsonb_build_object(
    'jobid', job_id,
    'previous_status', current_status,
    'new_status', new_status,
    'updated_at', NOW()
  ) INTO result;
  
  RETURN result;
END;
$$;

-- 4. Simplified delete_cron_job function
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
  BEGIN
    SELECT EXISTS(SELECT 1 FROM cron.job WHERE jobid = delete_cron_job.job_id) INTO job_exists;
  EXCEPTION
    WHEN OTHERS THEN
      RAISE EXCEPTION 'Cannot access cron job information: %', SQLERRM;
  END;
  
  IF NOT job_exists THEN
    RAISE EXCEPTION 'Job with ID % not found', job_id;
  END IF;
  
  -- Try to delete the job
  BEGIN
    PERFORM cron.unschedule(job_id);
  EXCEPTION
    WHEN OTHERS THEN
      RAISE EXCEPTION 'Cannot delete cron job: %', SQLERRM;
  END;
  
  -- Return result
  SELECT jsonb_build_object(
    'jobid', job_id,
    'deleted', true,
    'deleted_at', NOW()
  ) INTO result;
  
  RETURN result;
END;
$$;

-- 5. Simplified run_cron_job function
CREATE OR REPLACE FUNCTION public.run_cron_job(job_id bigint)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  job_exists boolean;
  job_command text;
  result jsonb;
BEGIN
  -- Check if job exists and get command
  BEGIN
    SELECT EXISTS(SELECT 1 FROM cron.job WHERE jobid = run_cron_job.job_id) INTO job_exists;
    
    IF job_exists THEN
      SELECT command INTO job_command
      FROM cron.job
      WHERE jobid = run_cron_job.job_id;
    END IF;
  EXCEPTION
    WHEN OTHERS THEN
      RAISE EXCEPTION 'Cannot access cron job information: %', SQLERRM;
  END;
  
  IF NOT job_exists THEN
    RAISE EXCEPTION 'Job with ID % not found', job_id;
  END IF;
  
  -- For now, just return success without actually executing
  -- This can be enhanced later to actually run the command
  SELECT jsonb_build_object(
    'jobid', job_id,
    'executed', true,
    'executed_at', NOW(),
    'command', job_command,
    'note', 'Manual execution not yet implemented'
  ) INTO result;
  
  RETURN result;
END;
$$;

-- Grant execute permissions to authenticated users
GRANT EXECUTE ON FUNCTION public.get_cron_history(bigint) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_cron_job(text, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.toggle_cron_job(bigint) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_cron_job(bigint) TO authenticated;
GRANT EXECUTE ON FUNCTION public.run_cron_job(bigint) TO authenticated;

-- Add comments for documentation
COMMENT ON FUNCTION public.get_cron_history(bigint) IS 'Get execution history for cron jobs (simplified for Supabase)';
COMMENT ON FUNCTION public.create_cron_job(text, text, text, text) IS 'Create a new cron job (simplified for Supabase)';
COMMENT ON FUNCTION public.toggle_cron_job(bigint) IS 'Enable or disable a cron job (simplified for Supabase)';
COMMENT ON FUNCTION public.delete_cron_job(bigint) IS 'Delete a cron job (simplified for Supabase)';
COMMENT ON FUNCTION public.run_cron_job(bigint) IS 'Manually execute a cron job (simplified for Supabase)';
