-- Fix Cron Execution Logging System
-- This script fixes the column reference issues in cron execution tracking

-- 1. Create our own execution tracking table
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

-- 2. Create indexes for fast lookups
CREATE INDEX IF NOT EXISTS idx_cron_execution_log_job_id ON public.cron_execution_log(job_id);
CREATE INDEX IF NOT EXISTS idx_cron_execution_log_started_at ON public.cron_execution_log(started_at DESC);

-- 3. Create function to log cron execution start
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

-- 4. Create function to log cron execution completion (FIXED VERSION)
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

-- 5. Grant permissions
GRANT ALL ON TABLE public.cron_execution_log TO authenticated;
GRANT ALL ON TABLE public.cron_execution_log TO service_role;
GRANT ALL ON TABLE public.cron_execution_log TO anon;

GRANT EXECUTE ON FUNCTION public.log_cron_start(BIGINT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.log_cron_start(BIGINT, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.log_cron_start(BIGINT, TEXT) TO anon;

GRANT EXECUTE ON FUNCTION public.log_cron_complete(BIGINT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.log_cron_complete(BIGINT, TEXT, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.log_cron_complete(BIGINT, TEXT, TEXT) TO anon;

-- 6. Test the functions
SELECT 'Testing log functions...' as test;
SELECT public.log_cron_start(1, 'test-job') as log_id;

-- 7. Check if the table was created successfully
SELECT 'CRON EXECUTION LOG TABLE STATUS' as check_type,
       COUNT(*) as total_logs
FROM public.cron_execution_log;

-- 8. Show recent execution logs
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
