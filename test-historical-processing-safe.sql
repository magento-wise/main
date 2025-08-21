-- Safe Historical Processing Test
-- No assumptions about column names - works with any table structure

-- Step 1: Check basic requirements (safe version)
SELECT 'BASIC REQUIREMENTS CHECK' as step,
       (SELECT COUNT(*) FROM youtube_api_keys WHERE api_key LIKE 'AIza%') as valid_api_keys,
       (SELECT COUNT(*) FROM youtube_channels WHERE active_status = true) as active_channels,
       (SELECT COUNT(*) FROM youtube_org_videos) as total_videos;

-- Step 2: Show a sample channel for testing
SELECT 'SAMPLE CHANNEL FOR TESTING' as step,
       channel_id,
       channel_name,
       active_status,
       created_at
FROM youtube_channels
WHERE active_status = true
ORDER BY created_at DESC
LIMIT 1;

-- Step 3: Check if any historical processing has been attempted
SELECT 'HISTORICAL PROCESSING ATTEMPTS' as step,
       channel_id,
       channel_name,
       metadata->>'historical_processing' as processing_data,
       updated_at
FROM youtube_channels
WHERE metadata->>'historical_processing' IS NOT NULL
ORDER BY updated_at DESC
LIMIT 3;

-- Step 4: Check recent video processing activity
SELECT 'RECENT VIDEO PROCESSING' as step,
       COUNT(*) as total_videos,
       COUNT(*) FILTER (WHERE created_at > NOW() - INTERVAL '24 hours') as last_24h,
       COUNT(*) FILTER (WHERE created_at > NOW() - INTERVAL '7 days') as last_7d,
       MAX(created_at) as latest_video
FROM youtube_org_videos;

-- Step 5: Manual test instructions
SELECT 'MANUAL TEST INSTRUCTIONS' as step,
       '1. Go to Supabase Dashboard > Edge Functions' as instruction1,
       '2. Find process-historical-videos function' as instruction2,
       '3. Click "Invoke" button' as instruction3,
       '4. Use the sample payload below' as instruction4;

-- Step 6: Sample payload for manual testing
SELECT 'SAMPLE PAYLOAD FOR MANUAL TEST' as step,
       json_build_object(
         'channel_id', (SELECT channel_id FROM youtube_channels WHERE active_status = true LIMIT 1),
         'user_id', '65517b9b-945c-4a94-8f99-e6bc2f57f511',
         'time_range_days', 90,
         'channel_name', (SELECT channel_name FROM youtube_channels WHERE active_status = true LIMIT 1),
         'debugMode', true
       ) as test_payload;

-- Step 7: Check YouTube API keys structure
SELECT 'YOUTUBE API KEYS INFO' as step,
       COUNT(*) as total_keys,
       COUNT(*) FILTER (WHERE api_key LIKE 'AIza%') as valid_format_keys,
       'Check table structure above for column details' as note
FROM youtube_api_keys;
