-- Fix get_active_cron_jobs function for Supabase compatibility
-- This function needs to handle the case where cron schema access is restricted

-- Drop the problematic function first
DROP FUNCTION IF EXISTS public.get_active_cron_jobs();

-- Create a safer version that handles schema access restrictions
CREATE OR REPLACE FUNCTION public.get_active_cron_jobs()
RETURNS TABLE(jobid bigint, schedule text, command text, jobname text, active boolean)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  -- Try to access cron.job with error handling
  BEGIN
    RETURN QUERY
    SELECT 
      j.jobid,
      j.schedule,
      j.command,
      j.jobname,
      j.active
    FROM cron.job j
    ORDER BY j.jobid;
  EXCEPTION
    WHEN insufficient_privilege THEN
      -- Return empty result if we don't have access to cron schema
      RETURN QUERY
      SELECT 
        NULL::bigint as jobid,
        NULL::text as schedule,
        NULL::text as command,
        NULL::text as jobname,
        NULL::boolean as active
      WHERE FALSE;
    WHEN undefined_table THEN
      -- Return empty result if cron.job table doesn't exist
      RETURN QUERY
      SELECT 
        NULL::bigint as jobid,
        NULL::text as schedule,
        NULL::text as command,
        NULL::text as jobname,
        NULL::boolean as active
      WHERE FALSE;
    WHEN OTHERS THEN
      -- Return empty result for any other error
      RETURN QUERY
      SELECT 
        NULL::bigint as jobid,
        NULL::text as schedule,
        NULL::text as command,
        NULL::text as jobname,
        NULL::boolean as active
      WHERE FALSE;
  END;
END;
$function$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION public.get_active_cron_jobs() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_active_cron_jobs() TO service_role;

-- Add comment
COMMENT ON FUNCTION public.get_active_cron_jobs() IS 'Get active cron jobs (safe for Supabase with error handling)';
