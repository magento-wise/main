-- Comprehensive Cron System Diagnostic
-- This script will identify the exact issue with cron job "Last Run" showing "Never"

-- 1. Check what cron-related tables exist
SELECT 
  'CRON TABLES AVAILABLE' as check_type,
  table_schema,
  table_name,
  table_type
FROM information_schema.tables
WHERE table_schema IN ('cron', 'pg_cron', 'public')
  AND table_name LIKE '%job%'
ORDER BY table_schema, table_name;

-- 2. Check if cron.job table exists and has data
SELECT 
  'CRON.JOB TABLE STATUS' as check_type,
  CASE 
    WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'cron' AND table_name = 'job')
    THEN '✅ cron.job table exists'
    ELSE '❌ cron.job table does not exist'
  END as job_table_status,
  CASE 
    WHEN EXISTS (SELECT 1 FROM cron.job)
    THEN (SELECT COUNT(*)::text FROM cron.job)
    ELSE '0'
  END as job_count;

-- 3. Check actual cron jobs and their status
SELECT 
  'ACTIVE CRON JOBS' as check_type,
  jobid,
  schedule,
  active,
  CASE 
    WHEN command LIKE '%youtube-monitor%' THEN 'YouTube Monitor'
    WHEN command LIKE '%schedule-youtube-monitor%' THEN 'Schedule YouTube Monitor'
    ELSE 'Other'
  END as job_type,
  CASE 
    WHEN active = true THEN '✅ Active'
    ELSE '❌ Inactive'
  END as status
FROM cron.job
ORDER BY jobid;

-- 4. Check if cron.job_run_details exists
SELECT 
  'JOB RUN DETAILS TABLE' as check_type,
  CASE 
    WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'cron' AND table_name = 'job_run_details')
    THEN '✅ cron.job_run_details exists'
    ELSE '❌ cron.job_run_details does not exist'
  END as run_details_status,
  CASE 
    WHEN EXISTS (SELECT 1 FROM cron.job_run_details)
    THEN (SELECT COUNT(*)::text FROM cron.job_run_details)
    ELSE '0'
  END as run_details_count;

-- 5. Check if cron.job_run exists (alternative table name)
SELECT 
  'JOB RUN TABLE' as check_type,
  CASE 
    WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'cron' AND table_name = 'job_run')
    THEN '✅ cron.job_run exists'
    ELSE '❌ cron.job_run does not exist'
  END as job_run_status,
  CASE 
    WHEN EXISTS (SELECT 1 FROM cron.job_run)
    THEN (SELECT COUNT(*)::text FROM cron.job_run)
    ELSE '0'
  END as job_run_count;

-- 6. Check pg_cron schema tables
SELECT 
  'PG_CRON TABLES' as check_type,
  table_schema,
  table_name,
  table_type
FROM information_schema.tables
WHERE table_schema = 'pg_cron'
  AND table_name LIKE '%job%'
ORDER BY table_name;

-- 7. Check if we can access any job run history
SELECT 
  'JOB RUN HISTORY ACCESS' as check_type,
  CASE 
    WHEN EXISTS (SELECT 1 FROM cron.job_run_details LIMIT 1)
    THEN '✅ Can access cron.job_run_details'
    ELSE '❌ Cannot access cron.job_run_details'
  END as run_details_access,
  CASE 
    WHEN EXISTS (SELECT 1 FROM cron.job_run LIMIT 1)
    THEN '✅ Can access cron.job_run'
    ELSE '❌ Cannot access cron.job_run'
  END as job_run_access,
  CASE 
    WHEN EXISTS (SELECT 1 FROM pg_cron.job_run_details LIMIT 1)
    THEN '✅ Can access pg_cron.job_run_details'
    ELSE '❌ Cannot access pg_cron.job_run_details'
  END as pg_cron_access;

-- 8. Check for any job run history in any available table
SELECT 
  'JOB RUN HISTORY DATA' as check_type,
  'cron.job_run_details' as table_name,
  CASE 
    WHEN EXISTS (SELECT 1 FROM cron.job_run_details)
    THEN (SELECT COUNT(*)::text FROM cron.job_run_details)
    ELSE '0'
  END as record_count
UNION ALL
SELECT 
  'JOB RUN HISTORY DATA' as check_type,
  'cron.job_run' as table_name,
  CASE 
    WHEN EXISTS (SELECT 1 FROM cron.job_run)
    THEN (SELECT COUNT(*)::text FROM cron.job_run)
    ELSE '0'
  END as record_count
UNION ALL
SELECT 
  'JOB RUN HISTORY DATA' as check_type,
  'pg_cron.job_run_details' as table_name,
  CASE 
    WHEN EXISTS (SELECT 1 FROM pg_cron.job_run_details)
    THEN (SELECT COUNT(*)::text FROM pg_cron.job_run_details)
    ELSE '0'
  END as record_count;

-- 9. Check if cron jobs have actually run recently
SELECT 
  'RECENT CRON ACTIVITY' as check_type,
  j.jobid,
  j.schedule,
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
  END as last_run_status
FROM cron.job j
ORDER BY j.jobid;
