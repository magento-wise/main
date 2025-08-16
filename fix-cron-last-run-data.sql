-- Fix cron dashboard last run data
-- Create a function to get last run information for cron jobs

-- First, check if we can access pg_cron.job_run_details
DO $$
BEGIN
  -- Check if the table exists and we have access
  IF EXISTS (
    SELECT 1 FROM information_schema.tables 
    WHERE table_schema = 'pg_cron' 
    AND table_name = 'job_run_details'
  ) THEN
    RAISE NOTICE 'pg_cron.job_run_details table exists';
  ELSE
    RAISE NOTICE 'pg_cron.job_run_details table does not exist';
  END IF;
END $$;

-- Create a function to get last run data for cron jobs
CREATE OR REPLACE FUNCTION get_cron_job_last_run(job_id INTEGER)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  last_run_record RECORD;
  result JSON;
BEGIN
  -- Try to get last run from pg_cron.job_run_details if it exists
  BEGIN
    SELECT 
      jobid,
      runid,
      job_pid,
      database,
      username,
      command,
      return_message,
      start_time,
      end_time,
      total_runtime,
      status
    INTO last_run_record
    FROM pg_cron.job_run_details
    WHERE jobid = get_cron_job_last_run.job_id
    ORDER BY start_time DESC
    LIMIT 1;
    
    IF FOUND THEN
      result := jsonb_build_object(
        'success', true,
        'lastRun', last_run_record.start_time,
        'endTime', last_run_record.end_time,
        'duration', last_run_record.total_runtime,
        'status', last_run_record.status,
        'returnMessage', last_run_record.return_message,
        'runId', last_run_record.runid
      );
    ELSE
      result := jsonb_build_object(
        'success', true,
        'lastRun', null,
        'message', 'No previous runs found for this job'
      );
    END IF;
  EXCEPTION WHEN OTHERS THEN
    -- If we can't access pg_cron.job_run_details, return null
    result := jsonb_build_object(
      'success', true,
      'lastRun', null,
      'message', 'Unable to access cron run history: ' || SQLERRM
    );
  END;
  
  RETURN result;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION get_cron_job_last_run(INTEGER) TO authenticated;

-- Create a function to get last run data for all jobs
CREATE OR REPLACE FUNCTION get_all_cron_jobs_with_last_run()
RETURNS TABLE(
  jobid INTEGER,
  schedule TEXT,
  command TEXT,
  nodename TEXT,
  nodeport INTEGER,
  database TEXT,
  username TEXT,
  active BOOLEAN,
  jobname TEXT,
  last_run TIMESTAMP WITH TIME ZONE,
  last_run_status TEXT,
  last_run_duration NUMERIC
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    j.jobid,
    j.schedule,
    j.command,
    j.nodename,
    j.nodeport,
    j.database,
    j.username,
    j.active,
    j.jobname,
    jrd.start_time as last_run,
    jrd.status as last_run_status,
    jrd.total_runtime as last_run_duration
  FROM pg_cron.job j
  LEFT JOIN LATERAL (
    SELECT 
      jobid,
      start_time,
      status,
      total_runtime
    FROM pg_cron.job_run_details
    WHERE jobid = j.jobid
    ORDER BY start_time DESC
    LIMIT 1
  ) jrd ON true
  WHERE j.active = true
  ORDER BY j.jobid;
EXCEPTION WHEN OTHERS THEN
  -- If we can't access the tables, return basic job info without last run data
  RETURN QUERY
  SELECT 
    j.jobid,
    j.schedule,
    j.command,
    j.nodename,
    j.nodeport,
    j.database,
    j.username,
    j.active,
    j.jobname,
    NULL::TIMESTAMP WITH TIME ZONE as last_run,
    NULL::TEXT as last_run_status,
    NULL::NUMERIC as last_run_duration
  FROM pg_cron.job j
  WHERE j.active = true
  ORDER BY j.jobid;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION get_all_cron_jobs_with_last_run() TO authenticated;

-- Test the functions
SELECT 'Cron last run functions created successfully!' as status;

-- Test getting last run for a specific job (replace 1 with an actual job ID)
SELECT get_cron_job_last_run(1) as test_last_run;

-- Test getting all jobs with last run data
SELECT * FROM get_all_cron_jobs_with_last_run() LIMIT 5;
