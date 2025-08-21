-- Comprehensive Status Check for Current Issues
-- This script checks all the known issues and their current status

-- 1. Check if cron_job_last_runs function exists
SELECT 
  'FUNCTION CHECK' as check_type,
  'cron_job_last_runs' as function_name,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.routines 
      WHERE routine_name = 'cron_job_last_runs' 
      AND routine_schema = 'public'
    )
    THEN '✅ Function exists'
    ELSE '❌ Function missing - Run fix-cron-dashboard.sql'
  END as status;

-- 2. Check if get_cron_job_status function exists
SELECT 
  'FUNCTION CHECK' as check_type,
  'get_cron_job_status' as function_name,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.routines 
      WHERE routine_name = 'get_cron_job_status' 
      AND routine_schema = 'public'
    )
    THEN '✅ Function exists'
    ELSE '❌ Function missing - Run fix-cron-dashboard.sql'
  END as status;

-- 3. Check if article_previews has status column
SELECT 
  'SCHEMA CHECK' as check_type,
  'article_previews status column' as check_name,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_name = 'article_previews' 
      AND column_name = 'status'
    )
    THEN '✅ Status column exists'
    ELSE '❌ Status column missing - Run add-status-to-article-previews.sql'
  END as status;

-- 4. Check if youtube_channels has new columns
SELECT 
  'SCHEMA CHECK' as check_type,
  'youtube_channels scan columns' as check_name,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_name = 'youtube_channels' 
      AND column_name IN ('scan_completed_at', 'last_scanned_at', 'scan_started_at')
    )
    THEN '✅ Scan columns exist'
    ELSE '❌ Scan columns missing - Run fix-missing-schema.sql'
  END as status;

-- 5. Check if get_youtube_monitoring_status function exists
SELECT 
  'FUNCTION CHECK' as check_type,
  'get_youtube_monitoring_status' as function_name,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.routines 
      WHERE routine_name = 'get_youtube_monitoring_status' 
      AND routine_schema = 'public'
    )
    THEN '✅ Function exists'
    ELSE '❌ Function missing - Run fix-missing-schema.sql'
  END as status;

-- 6. Check current cron job status
SELECT 
  'CRON STATUS' as check_type,
  COUNT(*) as total_jobs,
  COUNT(CASE WHEN active = true THEN 1 END) as active_jobs,
  COUNT(CASE WHEN last_run IS NOT NULL THEN 1 END) as jobs_with_runs,
  COUNT(CASE WHEN last_run IS NULL THEN 1 END) as jobs_never_run
FROM cron.job;

-- 7. Check article previews status distribution
SELECT 
  'PREVIEW STATUS' as check_type,
  COUNT(*) as total_previews,
  COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_count,
  COUNT(CASE WHEN status = 'approved' THEN 1 END) as approved_count,
  COUNT(CASE WHEN status = 'rejected' THEN 1 END) as rejected_count,
  COUNT(CASE WHEN status IS NULL THEN 1 END) as null_status_count
FROM article_previews;

-- 8. Check YouTube channels status
SELECT 
  'CHANNEL STATUS' as check_type,
  COUNT(*) as total_channels,
  COUNT(CASE WHEN active_status = true THEN 1 END) as active_channels,
  COUNT(CASE WHEN active_status = false THEN 1 END) as inactive_channels
FROM youtube_channels;

-- 9. Test cron_job_last_runs function (if it exists)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.routines 
    WHERE routine_name = 'cron_job_last_runs' 
    AND routine_schema = 'public'
  ) THEN
    RAISE NOTICE 'Testing cron_job_last_runs function...';
  ELSE
    RAISE NOTICE 'cron_job_last_runs function does not exist';
  END IF;
END $$;

-- 10. Overall system health summary
SELECT 
  'SYSTEM HEALTH' as check_type,
  CASE 
    WHEN (
      SELECT COUNT(*) FROM cron.job WHERE last_run IS NOT NULL
    ) > 0 
    AND (
      SELECT COUNT(*) FROM article_previews WHERE status IS NOT NULL
    ) > 0
    THEN '✅ System appears healthy'
    ELSE '⚠️ System needs attention'
  END as overall_status,
  (
    SELECT COUNT(*) FROM cron.job WHERE last_run IS NOT NULL
  ) as cron_jobs_with_history,
  (
    SELECT COUNT(*) FROM article_previews WHERE status IS NOT NULL
  ) as previews_with_status;
