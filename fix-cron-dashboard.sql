-- Fix Cron Dashboard "Last Run" Issue
-- This script creates a robust function that handles missing job run history tables

-- 1. Drop the existing function if it exists
DROP FUNCTION IF EXISTS public.cron_job_last_runs(bigint, integer);

-- 2. Create a new robust function that handles missing tables
CREATE OR REPLACE FUNCTION public.cron_job_last_runs(
  p_jobid bigint DEFAULT NULL,
  p_limit integer DEFAULT 10
)
RETURNS TABLE (
  runid bigint,
  jobid bigint,
  status text,
  return_message text,
  start_time timestamptz,
  end_time timestamptz,
  duration interval,
  data_source text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  table_exists boolean;
  has_data boolean;
BEGIN
  -- First, try to get data from cron.job_run_details
  BEGIN
    SELECT EXISTS (
      SELECT 1 FROM information_schema.tables 
      WHERE table_schema = 'cron' 
      AND table_name = 'job_run_details'
    ) INTO table_exists;
    
    IF table_exists THEN
      SELECT EXISTS (
        SELECT 1 FROM cron.job_run_details LIMIT 1
      ) INTO has_data;
      
      IF has_data THEN
        RETURN QUERY
        SELECT 
          r.runid,
          r.jobid,
          r.status,
          r.return_message,
          r.start_time,
          r.end_time,
          r.end_time - r.start_time as duration,
          'cron.job_run_details'::text as data_source
        FROM cron.job_run_details r
        WHERE (p_jobid IS NULL OR r.jobid = p_jobid)
        ORDER BY r.start_time DESC
        LIMIT p_limit;
        
        -- If we got data, return it
        IF FOUND THEN
          RETURN;
        END IF;
      END IF;
    END IF;
  EXCEPTION WHEN OTHERS THEN
    -- Table doesn't exist or we can't access it
    NULL;
  END;

  -- Second, try cron.job_run
  BEGIN
    SELECT EXISTS (
      SELECT 1 FROM information_schema.tables 
      WHERE table_schema = 'cron' 
      AND table_name = 'job_run'
    ) INTO table_exists;
    
    IF table_exists THEN
      SELECT EXISTS (
        SELECT 1 FROM cron.job_run LIMIT 1
      ) INTO has_data;
      
      IF has_data THEN
        RETURN QUERY
        SELECT 
          r.runid,
          r.jobid,
          r.status,
          r.return_message,
          r.start_time,
          r.end_time,
          r.end_time - r.start_time as duration,
          'cron.job_run'::text as data_source
        FROM cron.job_run r
        WHERE (p_jobid IS NULL OR r.jobid = p_jobid)
        ORDER BY r.start_time DESC
        LIMIT p_limit;
        
        -- If we got data, return it
        IF FOUND THEN
          RETURN;
        END IF;
      END IF;
    END IF;
  EXCEPTION WHEN OTHERS THEN
    -- Table doesn't exist or we can't access it
    NULL;
  END;

  -- Third, try pg_cron.job_run_details
  BEGIN
    SELECT EXISTS (
      SELECT 1 FROM information_schema.tables 
      WHERE table_schema = 'pg_cron' 
      AND table_name = 'job_run_details'
    ) INTO table_exists;
    
    IF table_exists THEN
      SELECT EXISTS (
        SELECT 1 FROM pg_cron.job_run_details LIMIT 1
      ) INTO has_data;
      
      IF has_data THEN
        RETURN QUERY
        SELECT 
          r.runid,
          r.jobid,
          r.status,
          r.return_message,
          r.start_time,
          r.end_time,
          r.end_time - r.start_time as duration,
          'pg_cron.job_run_details'::text as data_source
        FROM pg_cron.job_run_details r
        WHERE (p_jobid IS NULL OR r.jobid = p_jobid)
        ORDER BY r.start_time DESC
        LIMIT p_limit;
        
        -- If we got data, return it
        IF FOUND THEN
          RETURN;
        END IF;
      END IF;
    END IF;
  EXCEPTION WHEN OTHERS THEN
    -- Table doesn't exist or we can't access it
    NULL;
  END;

  -- If no job run history tables exist or have data, create synthetic entries
  -- based on the cron.job table's last_run field
  RETURN QUERY
  SELECT 
    j.jobid as runid,
    j.jobid,
    CASE 
      WHEN j.last_run IS NULL THEN 'Never Run'
      WHEN j.last_run < NOW() - INTERVAL '1 day' THEN 'Completed'
      ELSE 'Recent'
    END as status,
    CASE 
      WHEN j.last_run IS NULL THEN 'Job has never been executed'
      ELSE 'Last execution from cron.job table'
    END as return_message,
    j.last_run as start_time,
    j.last_run as end_time,
    INTERVAL '0' as duration,
    'cron.job (synthetic)'::text as data_source
  FROM cron.job j
  WHERE (p_jobid IS NULL OR j.jobid = p_jobid)
    AND j.last_run IS NOT NULL
  ORDER BY j.last_run DESC
  LIMIT p_limit;

  -- If still no data, return a placeholder for jobs that have never run
  IF NOT FOUND THEN
    RETURN QUERY
    SELECT 
      j.jobid as runid,
      j.jobid,
      'Never Run' as status,
      'Job has never been executed - no run history available' as return_message,
      NULL as start_time,
      NULL as end_time,
      NULL as duration,
      'placeholder'::text as data_source
    FROM cron.job j
    WHERE (p_jobid IS NULL OR j.jobid = p_jobid)
    ORDER BY j.jobid
    LIMIT p_limit;
  END IF;
END;
$$;

-- 3. Grant execute permission
GRANT EXECUTE ON FUNCTION public.cron_job_last_runs(bigint, integer) TO authenticated;

-- 4. Create a helper function to get cron job status
CREATE OR REPLACE FUNCTION public.get_cron_job_status()
RETURNS TABLE (
  jobid bigint,
  schedule text,
  active boolean,
  job_type text,
  last_run timestamptz,
  last_run_status text,
  next_run_estimate timestamptz,
  data_source text
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    j.jobid,
    j.schedule,
    j.active,
    CASE 
      WHEN j.command LIKE '%youtube-monitor%' THEN 'YouTube Monitor'
      WHEN j.command LIKE '%schedule-youtube-monitor%' THEN 'Schedule YouTube Monitor'
      ELSE 'Other'
    END as job_type,
    j.last_run,
    CASE 
      WHEN j.last_run IS NULL THEN 'Never'
      WHEN j.last_run < NOW() - INTERVAL '1 hour' THEN 'More than 1 hour ago'
      WHEN j.last_run < NOW() - INTERVAL '1 day' THEN 'Today'
      ELSE 'Recently'
    END as last_run_status,
    CASE 
      WHEN j.schedule = '0 */6 * * *' THEN 
        -- Every 6 hours: round up to next 6-hour interval
        date_trunc('hour', NOW()) + 
        INTERVAL '6 hours' * CEIL(EXTRACT(hour FROM NOW()) / 6.0)
      WHEN j.schedule = '0 */12 * * *' THEN 
        -- Every 12 hours: round up to next 12-hour interval
        date_trunc('hour', NOW()) + 
        INTERVAL '12 hours' * CEIL(EXTRACT(hour FROM NOW()) / 12.0)
      ELSE 
        -- Default: add 6 hours to now
        NOW() + INTERVAL '6 hours'
    END as next_run_estimate,
    'cron.job'::text as data_source
  FROM cron.job j
  ORDER BY j.jobid;
$$;

-- 5. Grant execute permission
GRANT EXECUTE ON FUNCTION public.get_cron_job_status() TO authenticated;

-- 6. Test the new functions
SELECT 
  'FUNCTION TEST' as test_type,
  'cron_job_last_runs' as function_name,
  COUNT(*) as result_count
FROM public.cron_job_last_runs();

SELECT 
  'FUNCTION TEST' as test_type,
  'get_cron_job_status' as function_name,
  COUNT(*) as result_count
FROM public.get_cron_job_status();
