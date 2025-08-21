-- Fix Cron System - Comprehensive Solution
-- This script ensures all cron-related functions exist and work properly

-- 1. Enable pg_cron extension if not already enabled
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- 2. Grant necessary permissions
GRANT USAGE ON SCHEMA cron TO authenticated;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA cron TO authenticated;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA cron TO authenticated;

-- 3. Create or replace the main cron jobs function
CREATE OR REPLACE FUNCTION public.get_all_cron_jobs_with_last_run()
RETURNS TABLE (
  jobid bigint,
  schedule text,
  command text,
  nodename text,
  nodeport integer,
  database text,
  username text,
  active boolean,
  jobname text,
  last_run timestamp with time zone,
  last_run_status text,
  last_run_duration interval,
  total_runs bigint,
  failed_runs bigint
) AS $$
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
    h.start_time as last_run,
    CASE 
      WHEN h.return_message LIKE '%succeeded%' THEN 'succeeded'
      WHEN h.return_message LIKE '%failed%' THEN 'failed'
      ELSE 'unknown'
    END as last_run_status,
    h.end_time - h.start_time as last_run_duration,
    COUNT(h.jobid) OVER (PARTITION BY j.jobid) as total_runs,
    COUNT(h.jobid) FILTER (WHERE h.return_message LIKE '%failed%') OVER (PARTITION BY j.jobid) as failed_runs
  FROM cron.job j
  LEFT JOIN cron.job_run_details h ON j.jobid = h.jobid
  WHERE h.start_time = (
    SELECT MAX(start_time) 
    FROM cron.job_run_details h2 
    WHERE h2.jobid = j.jobid
  ) OR h.start_time IS NULL
  ORDER BY j.jobid;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. Create function to get active cron jobs (fallback)
CREATE OR REPLACE FUNCTION public.get_active_cron_jobs()
RETURNS TABLE (
  jobid bigint,
  schedule text,
  command text,
  active boolean,
  jobname text
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    j.jobid,
    j.schedule,
    j.command,
    j.active,
    j.jobname
  FROM cron.job j
  WHERE j.active = true
  ORDER BY j.jobid;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 5. Create function to get cron job history
CREATE OR REPLACE FUNCTION public.get_cron_job_history(job_id bigint, limit_count integer DEFAULT 10)
RETURNS TABLE (
  runid bigint,
  jobid bigint,
  start_time timestamp with time zone,
  end_time timestamp with time zone,
  duration interval,
  return_message text,
  status text
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    h.runid,
    h.jobid,
    h.start_time,
    h.end_time,
    h.end_time - h.start_time as duration,
    h.return_message,
    CASE 
      WHEN h.return_message LIKE '%succeeded%' THEN 'succeeded'
      WHEN h.return_message LIKE '%failed%' THEN 'failed'
      ELSE 'unknown'
    END as status
  FROM cron.job_run_details h
  WHERE h.jobid = job_id
  ORDER BY h.start_time DESC
  LIMIT limit_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 6. Create function to get dashboard stats
CREATE OR REPLACE FUNCTION public.get_cron_dashboard_stats()
RETURNS TABLE (
  total_jobs bigint,
  active_jobs bigint,
  total_runs_today bigint,
  successful_runs_today bigint,
  failed_runs_today bigint,
  avg_duration_today interval,
  last_run_time timestamp with time zone
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(DISTINCT j.jobid) as total_jobs,
    COUNT(DISTINCT j.jobid) FILTER (WHERE j.active = true) as active_jobs,
    COUNT(h.runid) FILTER (WHERE h.start_time >= CURRENT_DATE) as total_runs_today,
    COUNT(h.runid) FILTER (WHERE h.start_time >= CURRENT_DATE AND h.return_message LIKE '%succeeded%') as successful_runs_today,
    COUNT(h.runid) FILTER (WHERE h.start_time >= CURRENT_DATE AND h.return_message LIKE '%failed%') as failed_runs_today,
    AVG(h.end_time - h.start_time) FILTER (WHERE h.start_time >= CURRENT_DATE) as avg_duration_today,
    MAX(h.start_time) as last_run_time
  FROM cron.job j
  LEFT JOIN cron.job_run_details h ON j.jobid = h.jobid;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 7. Create function to manually run a cron job
CREATE OR REPLACE FUNCTION public.run_cron_job_manual(job_id bigint)
RETURNS text AS $$
DECLARE
  job_command text;
  result text;
BEGIN
  -- Get the job command
  SELECT command INTO job_command
  FROM cron.job
  WHERE jobid = job_id AND active = true;
  
  IF NOT FOUND THEN
    RETURN 'Job not found or not active';
  END IF;
  
  -- Execute the job
  PERFORM cron.schedule_in_database(job_id, job_command, 'now');
  
  RETURN 'Job scheduled for immediate execution';
EXCEPTION
  WHEN OTHERS THEN
    RETURN 'Error: ' || SQLERRM;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 8. Grant execute permissions
GRANT EXECUTE ON FUNCTION public.get_all_cron_jobs_with_last_run() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_active_cron_jobs() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_cron_job_history(bigint, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_cron_dashboard_stats() TO authenticated;
GRANT EXECUTE ON FUNCTION public.run_cron_job_manual(bigint) TO authenticated;

-- 9. Create a table to track cron job status if it doesn't exist
CREATE TABLE IF NOT EXISTS public.cron_job_status (
  id SERIAL PRIMARY KEY,
  job_id bigint NOT NULL,
  job_name text,
  last_run_at timestamp with time zone,
  next_run_at timestamp with time zone,
  status text DEFAULT 'idle',
  error_message text,
  created_at timestamp with time zone DEFAULT NOW(),
  updated_at timestamp with time zone DEFAULT NOW()
);

-- 10. Create index for better performance
CREATE INDEX IF NOT EXISTS idx_cron_job_status_job_id ON public.cron_job_status(job_id);
CREATE INDEX IF NOT EXISTS idx_cron_job_status_last_run ON public.cron_job_status(last_run_at);

-- 11. Grant permissions on the status table
GRANT ALL PRIVILEGES ON TABLE public.cron_job_status TO authenticated;
GRANT USAGE, SELECT ON SEQUENCE public.cron_job_status_id_seq TO authenticated;

-- 12. Test the functions
DO $$
DECLARE
  job_count bigint;
  stats_record record;
BEGIN
  -- Test get_all_cron_jobs_with_last_run
  SELECT COUNT(*) INTO job_count FROM public.get_all_cron_jobs_with_last_run();
  RAISE NOTICE 'Found % cron jobs with last run data', job_count;
  
  -- Test get_cron_dashboard_stats
  SELECT * INTO stats_record FROM public.get_cron_dashboard_stats();
  RAISE NOTICE 'Dashboard stats - Total jobs: %, Active jobs: %, Runs today: %', 
    stats_record.total_jobs, stats_record.active_jobs, stats_record.total_runs_today;
END $$;
