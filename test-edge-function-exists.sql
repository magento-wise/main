-- Test if Edge Function Exists
-- Simple check for the process-historical-videos function

-- Step 1: Check if the function exists in the database
SELECT 'EDGE FUNCTION CHECK' as check_type,
       'process-historical-videos function should exist in Supabase Dashboard > Edge Functions' as note,
       'Go to: Supabase Dashboard > Edge Functions > process-historical-videos' as location;

-- Step 2: Show what the function should do
SELECT 'FUNCTION PURPOSE' as check_type,
       'This function processes historical videos from YouTube channels' as purpose,
       'It fetches videos from the last 90 days and creates article previews' as action;

-- Step 3: Show what we need for it to work
SELECT 'REQUIREMENTS' as check_type,
       '1. YouTube API keys in youtube_api_keys table' as req1,
       '2. Active channels in youtube_channels table' as req2,
       '3. Function deployed and accessible' as req3,
       '4. Proper permissions and network access' as req4;

-- Step 4: Show current state
SELECT 'CURRENT STATE' as check_type,
       (SELECT COUNT(*) FROM youtube_api_keys WHERE api_key LIKE 'AIza%') as valid_api_keys,
       (SELECT COUNT(*) FROM youtube_channels) as total_channels,
       (SELECT COUNT(*) FROM youtube_org_videos) as total_videos;

-- Step 5: Manual test instructions
SELECT 'MANUAL TEST STEPS' as check_type,
       '1. Open Supabase Dashboard' as step1,
       '2. Go to Edge Functions section' as step2,
       '3. Look for process-historical-videos' as step3,
       '4. Click "Invoke" if it exists' as step4,
       '5. Use the payload from step 6' as step5;

-- Step 6: Sample payload
SELECT 'SAMPLE PAYLOAD' as check_type,
       json_build_object(
         'channel_id', (SELECT channel_id FROM youtube_channels LIMIT 1),
         'user_id', '65517b9b-945c-4a94-8f99-e6bc2f57f511',
         'time_range_days', 90,
         'channel_name', (SELECT channel_name FROM youtube_channels LIMIT 1),
         'debugMode', true
       ) as test_payload;
