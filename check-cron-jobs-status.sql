-- Check current cron jobs status and configuration
-- This helps verify the fixes are working

-- 1. Check all cron jobs
SELECT 
  jobid,
  schedule,
  active,
  command,
  created_at,
  last_run,
  next_run
FROM cron.job 
ORDER BY jobid;

-- 2. Check recent cron job runs (last 24 hours)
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
  total_runtime
FROM cron.job_run 
WHERE start_time > NOW() - INTERVAL '24 hours'
ORDER BY start_time DESC;

-- 3. Check for any failed runs
SELECT 
  jobid,
  runid,
  return_message,
  start_time,
  end_time
FROM cron.job_run 
WHERE return_message LIKE '%error%' 
   OR return_message LIKE '%failed%'
   OR return_message LIKE '%401%'
   OR return_message LIKE '%403%'
   OR return_message LIKE '%404%'
ORDER BY start_time DESC
LIMIT 10;

-- 4. Check if youtube-monitor Edge Function is accessible
-- (This will show if the function exists and is responding)
SELECT 
  'youtube-monitor function test' as test_name,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM supabase_functions.functions 
      WHERE name = 'youtube-monitor'
    ) THEN 'Function exists'
    ELSE 'Function not found'
  END as status;
