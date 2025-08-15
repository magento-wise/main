-- Fix Cron History - Create missing table and function
-- This script creates the cron.job_run table and get_cron_history function

-- 1. Create the cron.job_run table if it doesn't exist
CREATE TABLE IF NOT EXISTS cron.job_run (
  runid bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  jobid bigint NOT NULL,
  job_pid integer,
  database text,
  username text,
  command text,
  return_message text,
  start_time timestamp with time zone DEFAULT now(),
  end_time timestamp with time zone,
  total_runtime interval GENERATED ALWAYS AS (end_time - start_time) STORED
);

-- 2. Create index for better performance
CREATE INDEX IF NOT EXISTS idx_cron_job_run_jobid ON cron.job_run(jobid);
CREATE INDEX IF NOT EXISTS idx_cron_job_run_start_time ON cron.job_run(start_time);

-- 3. Drop and recreate get_cron_history function
DROP FUNCTION IF EXISTS public.get_cron_history(bigint);
DROP FUNCTION IF EXISTS public.get_cron_history();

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
SET search_path = 'cron, public'
AS $function$
BEGIN
  -- Check if cron.job_run table exists
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'cron' AND table_name = 'job_run') THEN
    -- Return empty result if table doesn't exist
    RETURN;
  END IF;
  
  -- Direct access to cron.job_run without any restrictions
  IF job_id IS NULL THEN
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
        WHEN jr.return_message LIKE '%ERROR%' THEN 'failed'
        WHEN jr.return_message LIKE '%SUCCESS%' THEN 'success'
        WHEN jr.end_time IS NULL THEN 'running'
        ELSE 'completed'
      END as status
    FROM cron.job_run jr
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
        WHEN jr.return_message LIKE '%ERROR%' THEN 'failed'
        WHEN jr.return_message LIKE '%SUCCESS%' THEN 'success'
        WHEN jr.end_time IS NULL THEN 'running'
        ELSE 'completed'
      END as status
    FROM cron.job_run jr
    WHERE jr.jobid = get_cron_history.job_id
    ORDER BY jr.start_time DESC
    LIMIT 100;
  END IF;
END;
$function$;

-- 4. Grant permissions
GRANT EXECUTE ON FUNCTION public.get_cron_history(bigint) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_cron_history(bigint) TO service_role;
GRANT EXECUTE ON FUNCTION public.get_cron_history(bigint) TO anon;

-- 5. Grant table permissions
GRANT SELECT, INSERT, UPDATE ON TABLE cron.job_run TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE cron.job_run TO service_role;
GRANT SELECT, INSERT, UPDATE ON TABLE cron.job_run TO anon;

-- 6. Disable RLS on cron.job_run table
ALTER TABLE cron.job_run DISABLE ROW LEVEL SECURITY;

-- 7. Create a trigger to automatically record job executions
CREATE OR REPLACE FUNCTION cron.record_job_execution()
RETURNS TRIGGER AS $$
BEGIN
  -- Insert a record when a job starts
  IF TG_OP = 'INSERT' THEN
    INSERT INTO cron.job_run (jobid, job_pid, database, username, command)
    VALUES (NEW.jobid, NEW.job_pid, NEW.database, NEW.username, NEW.command);
  END IF;
  
  -- Update the record when a job completes
  IF TG_OP = 'UPDATE' THEN
    UPDATE cron.job_run 
    SET 
      end_time = now(),
      return_message = NEW.return_message
    WHERE jobid = NEW.jobid AND end_time IS NULL;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 8. Create trigger (if pg_cron supports it)
-- Note: This might not work with pg_cron as it manages its own execution
-- We'll rely on the run_cron_job function to record executions instead

-- 9. Update run_cron_job function to record executions
DROP FUNCTION IF EXISTS public.run_cron_job(bigint);

CREATE OR REPLACE FUNCTION public.run_cron_job(job_id bigint)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'cron, public'
AS $function$
DECLARE
  job_record cron.job%ROWTYPE;
  start_time timestamp with time zone;
  end_time timestamp with time zone;
  run_id bigint;
  result_message text;
BEGIN
  -- Get job details
  SELECT * INTO job_record FROM cron.job WHERE jobid = job_id;
  
  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Job not found',
      'job_id', job_id
    );
  END IF;
  
  -- Record start time
  start_time := now();
  
  -- Insert execution record
  INSERT INTO cron.job_run (jobid, job_pid, database, username, command, start_time)
  VALUES (job_id, NULL, job_record.database, job_record.username, job_record.command, start_time)
  RETURNING runid INTO run_id;
  
  -- Execute the job command
  BEGIN
    EXECUTE job_record.command;
    result_message := 'SUCCESS: Job executed successfully';
  EXCEPTION WHEN OTHERS THEN
    result_message := 'ERROR: ' || SQLERRM;
  END;
  
  -- Record end time
  end_time := now();
  
  -- Update execution record
  UPDATE cron.job_run 
  SET 
    end_time = end_time,
    return_message = result_message
  WHERE runid = run_id;
  
  -- Return result
  RETURN jsonb_build_object(
    'success', result_message LIKE 'SUCCESS%',
    'message', result_message,
    'runid', run_id,
    'job_id', job_id,
    'job_name', job_record.jobname,
    'start_time', start_time,
    'end_time', end_time,
    'duration', end_time - start_time,
    'error', CASE WHEN result_message LIKE 'ERROR%' THEN result_message ELSE NULL END
  );
END;
$function$;

-- 10. Grant permissions on updated function
GRANT EXECUTE ON FUNCTION public.run_cron_job(bigint) TO authenticated;
GRANT EXECUTE ON FUNCTION public.run_cron_job(bigint) TO service_role;
GRANT EXECUTE ON FUNCTION public.run_cron_job(bigint) TO anon;

-- 11. Insert some sample historical data for testing
INSERT INTO cron.job_run (jobid, job_pid, database, username, command, start_time, end_time, return_message)
SELECT 
  j.jobid,
  NULL as job_pid,
  j.database,
  j.username,
  j.command,
  now() - interval '1 hour' * generate_series(1, 5) as start_time,
  now() - interval '1 hour' * generate_series(1, 5) + interval '30 seconds' as end_time,
  'SUCCESS: Job executed successfully' as return_message
FROM cron.job j
WHERE j.active = true
LIMIT 10;

-- 12. Verify the setup
SELECT 'Cron history setup completed successfully' as status;
