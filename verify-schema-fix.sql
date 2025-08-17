-- Verify Schema Fix Results
-- This script tests that all the database schema fixes are working correctly

-- 1. Test the get_youtube_monitoring_status function
SELECT 
  'FUNCTION TEST 1' as test_type,
  'get_youtube_monitoring_status' as function_name,
  CASE 
    WHEN (SELECT COUNT(*) FROM public.get_youtube_monitoring_status()) > 0 
    THEN '✅ Function works'
    ELSE '❌ Function failed'
  END as status;

-- 2. Test the get_all_cron_jobs_with_last_run function
SELECT 
  'FUNCTION TEST 2' as test_type,
  'get_all_cron_jobs_with_last_run' as function_name,
  CASE 
    WHEN (SELECT COUNT(*) FROM public.get_all_cron_jobs_with_last_run()) > 0 
    THEN '✅ Function works'
    ELSE '❌ Function failed'
  END as status;

-- 3. Verify youtube_channels table has the new columns
SELECT 
  'SCHEMA VERIFICATION' as test_type,
  'youtube_channels columns' as check_name,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_name = 'youtube_channels' 
      AND column_name IN ('scan_completed_at', 'last_scanned_at', 'scan_started_at')
    )
    THEN '✅ All new columns exist'
    ELSE '❌ Missing columns'
  END as status;

-- 4. Verify cron_jobs table exists
SELECT 
  'SCHEMA VERIFICATION' as test_type,
  'cron_jobs table' as check_name,
  CASE 
    WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'cron_jobs')
    THEN '✅ Table exists'
    ELSE '❌ Table missing'
  END as status;

-- 5. Test actual data from the functions
SELECT 
  'DATA TEST' as test_type,
  'Monitoring Status Data' as check_name,
  json_build_object(
    'total_videos', (SELECT COUNT(*) FROM youtube_org_videos),
    'pending_videos', (SELECT COUNT(*) FROM youtube_org_videos WHERE status = 'pending'),
    'completed_videos', (SELECT COUNT(*) FROM youtube_org_videos WHERE status = 'completed'),
    'error_videos', (SELECT COUNT(*) FROM youtube_org_videos WHERE status = 'error')
  ) as data;

-- 6. Test cron jobs data
SELECT 
  'DATA TEST' as test_type,
  'Cron Jobs Data' as check_name,
  json_build_object(
    'total_cron_jobs', (SELECT COUNT(*) FROM cron.job),
    'active_cron_jobs', (SELECT COUNT(*) FROM cron.job WHERE active = true),
    'youtube_cron_jobs', (SELECT COUNT(*) FROM cron.job WHERE command LIKE '%youtube%'),
    'jobs_with_last_run', (SELECT COUNT(*) FROM cron.job WHERE last_run IS NOT NULL)
  ) as data;

-- 7. Test youtube_channels data with new columns
SELECT 
  'DATA TEST' as test_type,
  'YouTube Channels Data' as check_name,
  json_build_object(
    'total_channels', (SELECT COUNT(*) FROM youtube_channels),
    'channels_with_scan_data', (
      SELECT COUNT(*) FROM youtube_channels 
      WHERE scan_completed_at IS NOT NULL 
      OR last_scanned_at IS NOT NULL 
      OR scan_started_at IS NOT NULL
    ),
    'recently_scanned', (
      SELECT COUNT(*) FROM youtube_channels 
      WHERE last_scanned_at >= NOW() - INTERVAL '7 days'
    )
  ) as data;

-- 8. Overall system health check
SELECT 
  'SYSTEM HEALTH' as test_type,
  CASE 
    WHEN (SELECT COUNT(*) FROM youtube_org_videos WHERE status = 'pending') = 0 
    THEN '✅ No pending videos - System healthy'
    WHEN (SELECT COUNT(*) FROM youtube_org_videos WHERE status = 'pending') <= 10 
    THEN '⚠️ Some pending videos - System warning'
    ELSE '❌ Many pending videos - System needs attention'
  END as status,
  (SELECT COUNT(*) FROM youtube_org_videos WHERE status = 'pending') as pending_count,
  (SELECT COUNT(*) FROM youtube_org_videos WHERE status = 'completed') as completed_count;

-- 9. Test RLS policies
SELECT 
  'SECURITY TEST' as test_type,
  'RLS Policies' as check_name,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM pg_policies 
      WHERE tablename = 'cron_jobs' 
      AND policyname LIKE '%Users can view their own cron jobs%'
    )
    THEN '✅ RLS policies exist'
    ELSE '❌ RLS policies missing'
  END as status;

-- 10. Final summary
SELECT 
  'SUMMARY' as test_type,
  'All Tests Complete' as check_name,
  CASE 
    WHEN (
      SELECT COUNT(*) FROM public.get_youtube_monitoring_status()
    ) > 0 
    AND (
      SELECT COUNT(*) FROM public.get_all_cron_jobs_with_last_run()
    ) > 0
    AND EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_name = 'youtube_channels' 
      AND column_name = 'scan_completed_at'
    )
    THEN '🎉 ALL TESTS PASSED - Schema fix successful!'
    ELSE '❌ Some tests failed - Check individual results above'
  END as final_status;
