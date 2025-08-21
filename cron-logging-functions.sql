-- Cron Logging Functions
-- Run this AFTER the table is created successfully

-- Function to log cron execution start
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

-- Function to log cron execution completion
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

-- Grant permissions
GRANT EXECUTE ON FUNCTION public.log_cron_start(BIGINT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.log_cron_start(BIGINT, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.log_cron_start(BIGINT, TEXT) TO anon;

GRANT EXECUTE ON FUNCTION public.log_cron_complete(BIGINT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.log_cron_complete(BIGINT, TEXT, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.log_cron_complete(BIGINT, TEXT, TEXT) TO anon;

-- Test the functions
SELECT 'Testing log functions...' as test;
SELECT public.log_cron_start(1, 'test-job') as log_id;
