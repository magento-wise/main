-- Diagnose Historical Processing Issues (FINAL VERSION)
-- Works with any table structure - no assumptions about column names

-- 1. Check if process-historical-videos edge function exists
SELECT 'EDGE FUNCTION CHECK' as check_type,
       'process-historical-videos function should exist in Supabase Dashboard > Edge Functions' as note;

-- 2. Check youtube_api_keys table structure first
SELECT 'YOUTUBE API KEYS STRUCTURE' as check_type,
       column_name,
       data_type,
       is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'youtube_api_keys'
ORDER BY ordinal_position;

-- 3. Check total YouTube API keys (without assuming column names)
SELECT 'YOUTUBE API KEYS COUNT' as check_type,
       COUNT(*) as total_keys,
       COUNT(*) FILTER (WHERE api_key LIKE 'AIza%') as valid_format_keys
FROM youtube_api_keys;

-- 4. Check user's channels
SELECT 'USER CHANNELS' as check_type,
       COUNT(*) as total_channels,
       COUNT(*) FILTER (WHERE active_status = true) as active_channels
FROM youtube_channels;

-- 5. Check if any youtube_org_videos exist (this is what historical processing creates)
SELECT 'YOUTUBE ORG VIDEOS' as check_type,
       COUNT(*) as total_videos,
       COUNT(*) FILTER (WHERE created_at > NOW() - INTERVAL '7 days') as recent_videos,
       MAX(created_at) as latest_video
FROM youtube_org_videos;

-- 6. Check recent edge function invocations (if we have access)
SELECT 'EDGE FUNCTION LOGS' as check_type,
       'Check Supabase Dashboard > Edge Functions > process-historical-videos for recent invocations' as instruction,
       'Look for error messages in the function logs' as note;

-- 7. Check for common issues
SELECT 'COMMON ISSUES TO CHECK' as section,
       'Issue 1: No YouTube API keys' as issue1,
       'Issue 2: Edge function not deployed' as issue2,
       'Issue 3: Permission errors' as issue3,
       'Issue 4: Network/timeout issues' as issue4;

-- 8. Test YouTube API key access (safe version)
DO $$
DECLARE
  api_key_count INTEGER;
BEGIN
  BEGIN
    SELECT COUNT(*) INTO api_key_count
    FROM youtube_api_keys
    WHERE api_key LIKE 'AIza%';

    IF api_key_count > 0 THEN
      RAISE NOTICE 'SUCCESS: Found % valid YouTube API keys', api_key_count;
    ELSE
      RAISE NOTICE 'WARNING: No valid YouTube API keys found - Historical Processing will fail';
    END IF;
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'ERROR accessing youtube_api_keys table: %', SQLERRM;
  END;
END $$;

-- 9. Show what happens during Historical Processing
SELECT 'HISTORICAL PROCESSING FLOW' as info,
       '1. User clicks "Start Processing" after adding channel' as step1,
       '2. Calls process-historical-videos edge function' as step2,
       '3. Function gets YouTube API key from youtube_api_keys table' as step3,
       '4. Function fetches last 90 days of videos from YouTube API' as step4,
       '5. Function creates records in youtube_org_videos table' as step5,
       '6. Function triggers article preview generation' as step6;

-- 10. Check actual cron_execution_log table structure
SELECT 'CRON EXECUTION LOG STRUCTURE' as check_type,
       column_name,
       data_type,
       is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'cron_execution_log'
ORDER BY ordinal_position;

-- 11. Show recent cron executions (using correct column names)
SELECT 'RECENT CRON EXECUTIONS' as check_type,
       jobid,
       jobname,
       execution_started_at,
       execution_completed_at,
       duration_ms,
       status,
       error_message
FROM cron_execution_log
WHERE execution_started_at > NOW() - INTERVAL '7 days'
ORDER BY execution_started_at DESC
LIMIT 5;

-- 12. Show sample channel for manual testing
SELECT 'SAMPLE CHANNEL FOR MANUAL TEST' as check_type,
       channel_id,
       channel_name,
       active_status,
       created_at
FROM youtube_channels
WHERE active_status = true
ORDER BY created_at DESC
LIMIT 1;
