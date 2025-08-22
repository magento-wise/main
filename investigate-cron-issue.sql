-- Investigate Cron Job Issue
-- This script will help us understand why the Cron_N Dashboard shows "last job never"

-- 1. Check if the cron_execution_log table exists and has data
SELECT 'CRON EXECUTION LOG TABLE STATUS' as check_type,
       EXISTS (
         SELECT FROM information_schema.tables 
         WHERE table_schema = 'public' 
         AND table_name = 'cron_execution_log'
       ) as table_exists,
       COALESCE((SELECT COUNT(*) FROM public.cron_execution_log), 0) as total_logs;

-- 2. Check what cron jobs currently exist
SELECT 'CURRENT CRON JOBS' as check_type,
       jobid,
       jobname,
       schedule,
       active,
       command
FROM cron.job
ORDER BY jobid;

-- 3. Test the get_all_cron_jobs_with_last_run function
SELECT 'DASHBOARD FUNCTION TEST' as check_type,
       jobid,
       schedule,
       active,
       last_run,
       last_run_status,
       duration_seconds
FROM public.get_all_cron_jobs_with_last_run()
ORDER BY jobid;

-- 4. Check if there are any recent job executions in the cron.job_run_details table
SELECT 'CRON JOB RUN DETAILS' as check_type,
       jobid,
       runid,
       job_pid,
       database,
       username,
       command,
       return_message,
       errors,
       start_time,
       end_time,
       total_runtime
FROM cron.job_run_details
ORDER BY start_time DESC
LIMIT 10;

-- 5. Check if the pg_cron extension is properly installed
SELECT 'PG_CRON EXTENSION STATUS' as check_type,
       extname,
       extversion
FROM pg_extension
WHERE extname = 'pg_cron';

-- 6. Check if we have permission to access cron schema
SELECT 'CRON SCHEMA ACCESS' as check_type,
       has_schema_privilege('cron', 'USAGE') as has_usage,
       has_table_privilege('cron.job', 'SELECT') as can_select_jobs,
       has_table_privilege('cron.job_run_details', 'SELECT') as can_select_run_details;

-- 7. Check if there are any recent system logs or errors
SELECT 'RECENT SYSTEM LOGS' as check_type,
       log_time,
       user_name,
       database_name,
       command_tag,
       message
FROM pg_stat_activity
WHERE application_name LIKE '%cron%'
   OR query LIKE '%cron%'
ORDER BY log_time DESC
LIMIT 5;
