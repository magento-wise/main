-- Test Historical Processing
-- This script will help diagnose why Historical Processing isn't working

-- Step 1: Check current state
SELECT 'CURRENT STATE CHECK' as step,
       COUNT(*) as total_channels,
       COUNT(*) FILTER (WHERE active_status = true) as active_channels,
       COUNT(*) FILTER (WHERE metadata->>'historical_processing' IS NOT NULL) as channels_with_processing
FROM youtube_channels;

-- Step 2: Check YouTube API keys
SELECT 'YOUTUBE API KEYS CHECK' as step,
       COUNT(*) as total_keys,
       COUNT(*) FILTER (WHERE is_active = true) as active_keys,
       COUNT(*) FILTER (WHERE api_key LIKE 'AIza%') as valid_format_keys
FROM youtube_api_keys;

-- Step 3: Show a sample channel for testing
SELECT 'SAMPLE CHANNEL FOR TESTING' as step,
       channel_id,
       channel_name,
       active_status,
       metadata->>'historical_processing' as processing_status
FROM youtube_channels
WHERE active_status = true
LIMIT 1;

-- Step 4: Manual trigger test (commented out - uncomment to test)
-- This would manually trigger the process-historical-videos function
-- SELECT 'MANUAL TRIGGER TEST' as step,
--        'To test manually, go to Supabase Dashboard > Edge Functions > process-historical-videos' as instruction,
--        'Use this payload:' as payload_label,
--        json_build_object(
--          'channel_id', (SELECT channel_id FROM youtube_channels WHERE active_status = true LIMIT 1),
--          'user_id', '65517b9b-945c-4a94-8f99-e6bc2f57f511',
--          'time_range_days', 90,
--          'channel_name', (SELECT channel_name FROM youtube_channels WHERE active_status = true LIMIT 1),
--          'debugMode', true
--        ) as test_payload;

-- Step 5: Check for recent processing attempts
SELECT 'RECENT PROCESSING ATTEMPTS' as step,
       channel_id,
       channel_name,
       metadata->>'historical_processing' as processing_data,
       updated_at
FROM youtube_channels
WHERE metadata->>'historical_processing' IS NOT NULL
  AND updated_at > NOW() - INTERVAL '7 days'
ORDER BY updated_at DESC;

-- Step 6: Check if youtube_org_videos were created recently
SELECT 'RECENT VIDEOS CHECK' as step,
       COUNT(*) as total_videos,
       COUNT(*) FILTER (WHERE created_at > NOW() - INTERVAL '7 days') as recent_videos,
       MAX(created_at) as latest_video_created
FROM youtube_org_videos;

-- Step 7: Common issues summary
SELECT 'COMMON ISSUES SUMMARY' as section,
       CASE 
         WHEN (SELECT COUNT(*) FROM youtube_api_keys WHERE is_active = true) = 0 
         THEN '❌ No active YouTube API keys'
         ELSE '✅ Active YouTube API keys found'
       END as api_keys_status,
       CASE 
         WHEN (SELECT COUNT(*) FROM youtube_channels WHERE active_status = true) = 0 
         THEN '❌ No active channels'
         ELSE '✅ Active channels found'
       END as channels_status,
       CASE 
         WHEN (SELECT COUNT(*) FROM youtube_org_videos WHERE created_at > NOW() - INTERVAL '7 days') = 0 
         THEN '❌ No recent videos processed'
         ELSE '✅ Recent videos found'
       END as processing_status;
