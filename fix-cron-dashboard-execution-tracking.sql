-- Fix Cron Dashboard Execution Tracking
-- This will transform "Last Run: never" into real execution history

-- Step 1: Create our own execution tracking table
CREATE TABLE IF NOT EXISTS public.cron_execution_log (
  id BIGSERIAL PRIMARY KEY,
  job_id BIGINT NOT NULL,
  job_name TEXT,
  started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE,
  status TEXT DEFAULT 'running',
  return_message TEXT,
  duration_seconds INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 2: Create indexes for fast lookups
CREATE INDEX IF NOT EXISTS idx_cron_execution_log_job_id ON public.cron_execution_log(job_id);
CREATE INDEX IF NOT EXISTS idx_cron_execution_log_started_at ON public.cron_execution_log(started_at DESC);

-- Step 3: Create function to log cron execution start
CREATE OR REPLACE FUNCTION public.log_cron_start(p_job_id BIGINT, p_job_name TEXT DEFAULT NULL)
RETURNS BIGINT
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
DECLARE
  log_id BIGINT;
BEGIN
  INSERT INTO public.cron_execution_log (job_id, job_name, started_at, status)
  VALUES (p_job_id, p_job_name, NOW(), 'running')
  RETURNING id INTO log_id;

  RETURN log_id;
END;
$function$;

-- Step 4: Create function to log cron execution completion (FIXED VERSION)
CREATE OR REPLACE FUNCTION public.log_cron_complete(p_log_id BIGINT, p_status TEXT DEFAULT 'success', p_message TEXT DEFAULT NULL)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
DECLARE
  start_time TIMESTAMP WITH TIME ZONE;
BEGIN
  -- First get the start time for duration calculation
  SELECT started_at INTO start_time
  FROM public.cron_execution_log
  WHERE id = p_log_id;

  -- Update the completion record
  UPDATE public.cron_execution_log
  SET completed_at = NOW(),
      status = p_status,
      return_message = p_message,
      duration_seconds = EXTRACT(EPOCH FROM (NOW() - start_time))::INTEGER
  WHERE id = p_log_id;
END;
$function$;

-- Step 5: Grant permissions
GRANT ALL ON TABLE public.cron_execution_log TO authenticated;
GRANT ALL ON TABLE public.cron_execution_log TO service_role;
GRANT ALL ON TABLE public.cron_execution_log TO anon;

GRANT EXECUTE ON FUNCTION public.log_cron_start(BIGINT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.log_cron_start(BIGINT, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.log_cron_start(BIGINT, TEXT) TO anon;

GRANT EXECUTE ON FUNCTION public.log_cron_complete(BIGINT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.log_cron_complete(BIGINT, TEXT, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.log_cron_complete(BIGINT, TEXT, TEXT) TO anon;

-- Step 6: Update the dashboard function to use our execution log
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
    COALESCE(el.started_at, NULL) as last_run,
    COALESCE(el.status, 'never') as last_run_status,
    el.duration_seconds,
    -- Calculate next run based on schedule (simplified)
    CASE 
      WHEN j.active THEN NOW() + INTERVAL '1 hour' -- Placeholder for next run
      ELSE NULL
    END as next_run
  FROM cron.job j
  LEFT JOIN (
    SELECT DISTINCT ON (job_id) 
      job_id,
      started_at,
      status,
      duration_seconds
    FROM public.cron_execution_log
    ORDER BY job_id, started_at DESC
  ) el ON j.jobid = el.job_id
  ORDER BY j.jobid;
END;
$function$;

-- Step 7: Test the functions
SELECT 'Testing log functions...' as test;
SELECT public.log_cron_start(1, 'test-job') as log_id;

-- Step 8: Check if the table was created successfully
SELECT 'CRON EXECUTION LOG TABLE STATUS' as check_type,
       COUNT(*) as total_logs
FROM public.cron_execution_log;

-- Step 9: Show recent execution logs
SELECT 'RECENT EXECUTION LOGS' as check_type,
       id,
       job_id,
       job_name,
       started_at,
       completed_at,
       status,
       duration_seconds,
       return_message
FROM public.cron_execution_log
ORDER BY created_at DESC
LIMIT 10;

-- Step 10: Test the updated dashboard function
SELECT 'UPDATED DASHBOARD FUNCTION TEST' as check_type,
       jobid,
       schedule,
       active,
       last_run,
       last_run_status,
       duration_seconds
FROM public.get_all_cron_jobs_with_last_run()
LIMIT 5;
