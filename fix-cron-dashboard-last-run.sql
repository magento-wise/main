-- Fix Cron Dashboard Last Run Issue
-- This script will fix the "last job never" problem by properly accessing cron execution data

-- Step 1: Create a better function that uses the native cron.job_run_details table
CREATE OR REPLACE FUNCTION public.get_all_cron_jobs_with_last_run()
RETURNS TABLE (
  jobid BIGINT,
  schedule TEXT,
  command TEXT,
  active BOOLEAN,
  last_run TIMESTAMP WITH TIME ZONE,
  last_run_status TEXT,
  duration_seconds INTEGER,
  next_run TIMESTAMP WITH TIME ZONE
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
BEGIN
  RETURN QUERY
  SELECT 
    j.jobid,
    j.schedule,
    j.command,
    j.active,
    -- Get the most recent run from cron.job_run_details
    COALESCE(
      (SELECT jrd.start_time 
       FROM cron.job_run_details jrd 
       WHERE jrd.jobid = j.jobid 
       ORDER BY jrd.start_time DESC 
       LIMIT 1), 
      NULL
    ) as last_run,
    -- Determine status based on return_message and errors
    CASE 
      WHEN EXISTS (
        SELECT 1 FROM cron.job_run_details jrd 
        WHERE jrd.jobid = j.jobid 
        ORDER BY jrd.start_time DESC 
        LIMIT 1
      ) THEN
        CASE 
          WHEN (SELECT jrd.return_message 
                FROM cron.job_run_details jrd 
                WHERE jrd.jobid = j.jobid 
                ORDER BY jrd.start_time DESC 
                LIMIT 1) IS NOT NULL 
               AND (SELECT jrd.return_message 
                    FROM cron.job_run_details jrd 
                    WHERE jrd.jobid = j.jobid 
                    ORDER BY jrd.start_time DESC 
                    LIMIT 1) != '' THEN 'succeeded'
          WHEN (SELECT jrd.errors 
                FROM cron.job_run_details jrd 
                WHERE jrd.jobid = j.jobid 
                ORDER BY jrd.start_time DESC 
                LIMIT 1) IS NOT NULL 
               AND (SELECT jrd.errors 
                    FROM cron.job_run_details jrd 
                    WHERE jrd.jobid = j.jobid 
                    ORDER BY jrd.start_time DESC 
                    LIMIT 1) != '' THEN 'failed'
          ELSE 'unknown'
        END
      ELSE 'never'
    END as last_run_status,
    -- Get duration from total_runtime
    COALESCE(
      (SELECT jrd.total_runtime 
       FROM cron.job_run_details jrd 
       WHERE jrd.jobid = j.jobid 
       ORDER BY jrd.start_time DESC 
       LIMIT 1), 
      0
    ) as duration_seconds,
    -- Calculate next run based on schedule (simplified)
    CASE 
      WHEN j.active THEN 
        COALESCE(
          (SELECT jrd.start_time + 
                  CASE 
                    WHEN j.schedule LIKE '%* * * *' THEN INTERVAL '1 minute'
                    WHEN j.schedule LIKE '%* * *' THEN INTERVAL '1 hour'
                    WHEN j.schedule LIKE '%* *' THEN INTERVAL '1 day'
                    WHEN j.schedule LIKE '%*' THEN INTERVAL '1 month'
                    ELSE INTERVAL '1 hour'
                  END
           FROM cron.job_run_details jrd 
           WHERE jrd.jobid = j.jobid 
           ORDER BY jrd.start_time DESC 
           LIMIT 1),
          NOW() + INTERVAL '1 hour'
        )
      ELSE NULL
    END as next_run
  FROM cron.job j
  ORDER BY j.jobid;
END;
$function$;

-- Step 2: Grant execute permission
GRANT EXECUTE ON FUNCTION public.get_all_cron_jobs_with_last_run() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_all_cron_jobs_with_last_run() TO service_role;
GRANT EXECUTE ON FUNCTION public.get_all_cron_jobs_with_last_run() TO anon;

-- Step 3: Create a function to manually trigger a test execution for debugging
CREATE OR REPLACE FUNCTION public.test_cron_job_execution(p_job_id BIGINT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
DECLARE
  job_command TEXT;
  job_name TEXT;
  result TEXT;
BEGIN
  -- Get the job command
  SELECT command, jobname INTO job_command, job_name
  FROM cron.job
  WHERE jobid = p_job_id;
  
  IF NOT FOUND THEN
    RETURN 'Job not found with ID: ' || p_job_id;
  END IF;
  
  -- Execute the command
  BEGIN
    EXECUTE job_command;
    result := 'Job executed successfully: ' || job_name;
  EXCEPTION WHEN OTHERS THEN
    result := 'Job execution failed: ' || job_name || ' - Error: ' || SQLERRM;
  END;
  
  RETURN result;
END;
$function$;

-- Step 4: Grant execute permission for test function
GRANT EXECUTE ON FUNCTION public.test_cron_job_execution(BIGINT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.test_cron_job_execution(BIGINT) TO service_role;

-- Step 5: Create a function to get detailed job statistics
CREATE OR REPLACE FUNCTION public.get_cron_job_statistics()
RETURNS TABLE (
  jobid BIGINT,
  jobname TEXT,
  total_runs BIGINT,
  successful_runs BIGINT,
  failed_runs BIGINT,
  last_run_time TIMESTAMP WITH TIME ZONE,
  average_duration NUMERIC,
  success_rate NUMERIC
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
BEGIN
  RETURN QUERY
  SELECT 
    j.jobid,
    j.jobname,
    COUNT(jrd.runid) as total_runs,
    COUNT(CASE WHEN jrd.return_message IS NOT NULL AND jrd.return_message != '' THEN 1 END) as successful_runs,
    COUNT(CASE WHEN jrd.errors IS NOT NULL AND jrd.errors != '' THEN 1 END) as failed_runs,
    MAX(jrd.start_time) as last_run_time,
    AVG(jrd.total_runtime) as average_duration,
    CASE 
      WHEN COUNT(jrd.runid) > 0 THEN 
        ROUND(
          (COUNT(CASE WHEN jrd.return_message IS NOT NULL AND jrd.return_message != '' THEN 1 END)::NUMERIC / COUNT(jrd.runid)::NUMERIC) * 100, 
          2
        )
      ELSE 0 
    END as success_rate
  FROM cron.job j
  LEFT JOIN cron.job_run_details jrd ON j.jobid = jrd.jobid
  GROUP BY j.jobid, j.jobname
  ORDER BY j.jobid;
END;
$function$;

-- Step 6: Grant execute permission for statistics function
GRANT EXECUTE ON FUNCTION public.get_cron_job_statistics() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_cron_job_statistics() TO service_role;
GRANT EXECUTE ON FUNCTION public.get_cron_job_statistics() TO anon;

-- Step 7: Test the updated function
SELECT 'TESTING UPDATED FUNCTION' as test_type,
       jobid,
       schedule,
       active,
       last_run,
       last_run_status,
       duration_seconds
FROM public.get_all_cron_jobs_with_last_run()
ORDER BY jobid;

-- Step 8: Show job statistics
SELECT 'JOB STATISTICS' as stats_type,
       jobid,
       jobname,
       total_runs,
       successful_runs,
       failed_runs,
       last_run_time,
       average_duration,
       success_rate
FROM public.get_cron_job_statistics()
ORDER BY jobid;
