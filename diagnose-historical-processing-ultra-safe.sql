-- Ultra-Safe Historical Processing Diagnostic
-- Checks all table structures first before making any queries

-- Step 1: Check youtube_api_keys table structure
SELECT 'YOUTUBE API KEYS STRUCTURE' as check_type,
       column_name,
       data_type,
       is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'youtube_api_keys'
ORDER BY ordinal_position;

-- Step 2: Check youtube_channels table structure
SELECT 'YOUTUBE CHANNELS STRUCTURE' as check_type,
       column_name,
       data_type,
       is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'youtube_channels'
ORDER BY ordinal_position;

-- Step 3: Check youtube_org_videos table structure
SELECT 'YOUTUBE ORG VIDEOS STRUCTURE' as check_type,
       column_name,
       data_type,
       is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'youtube_org_videos'
ORDER BY ordinal_position;

-- Step 4: Check cron_execution_log table structure
SELECT 'CRON EXECUTION LOG STRUCTURE' as check_type,
       column_name,
       data_type,
       is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'cron_execution_log'
ORDER BY ordinal_position;

-- Step 5: Basic counts (using only confirmed columns)
SELECT 'BASIC COUNTS' as check_type,
       (SELECT COUNT(*) FROM youtube_api_keys) as total_api_keys,
       (SELECT COUNT(*) FROM youtube_channels) as total_channels,
       (SELECT COUNT(*) FROM youtube_org_videos) as total_videos;

-- Step 6: Check for valid API keys (safe)
SELECT 'VALID API KEYS' as check_type,
       COUNT(*) as valid_format_keys
FROM youtube_api_keys
WHERE api_key LIKE 'AIza%';

-- Step 7: Check for active channels (safe - only if active_status column exists)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'youtube_channels' 
    AND column_name = 'active_status'
  ) THEN
    PERFORM format('
      SELECT ''ACTIVE CHANNELS'' as check_type,
             COUNT(*) as active_channels
      FROM youtube_channels
      WHERE active_status = true;
    ');
  ELSE
    RAISE NOTICE 'active_status column does not exist in youtube_channels table';
  END IF;
END $$;

-- Step 8: Check for recent videos (safe - only if created_at column exists)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'youtube_org_videos' 
    AND column_name = 'created_at'
  ) THEN
    PERFORM format('
      SELECT ''RECENT VIDEOS'' as check_type,
             COUNT(*) as recent_videos,
             MAX(created_at) as latest_video
      FROM youtube_org_videos
      WHERE created_at > NOW() - INTERVAL ''7 days'';
    ');
  ELSE
    RAISE NOTICE 'created_at column does not exist in youtube_org_videos table';
  END IF;
END $$;

-- Step 9: Show sample data from each table
SELECT 'SAMPLE YOUTUBE API KEYS' as check_type,
       id,
       LEFT(api_key, 10) || '...' as key_preview,
       created_at
FROM youtube_api_keys
LIMIT 3;

-- Step 10: Show sample channels (safe)
SELECT 'SAMPLE CHANNELS' as check_type,
       channel_id,
       channel_name,
       created_at
FROM youtube_channels
LIMIT 3;

-- Step 11: Show sample videos (safe)
SELECT 'SAMPLE VIDEOS' as check_type,
       video_id,
       created_at
FROM youtube_org_videos
LIMIT 3;

-- Step 12: Manual testing instructions
SELECT 'MANUAL TESTING INSTRUCTIONS' as check_type,
       '1. Go to Supabase Dashboard > Edge Functions' as step1,
       '2. Find process-historical-videos function' as step2,
       '3. Click "Invoke" button' as step3,
       '4. Use sample payload from step 13' as step4;

-- Step 13: Sample payload for manual testing (safe)
SELECT 'SAMPLE PAYLOAD FOR MANUAL TEST' as check_type,
       json_build_object(
         'channel_id', (SELECT channel_id FROM youtube_channels LIMIT 1),
         'user_id', '65517b9b-945c-4a94-8f99-e6bc2f57f511',
         'time_range_days', 90,
         'channel_name', (SELECT channel_name FROM youtube_channels LIMIT 1),
         'debugMode', true
       ) as test_payload;
