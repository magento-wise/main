-- Final Safe Historical Processing Diagnostic
-- Only uses columns that definitely exist - no assumptions

-- Step 1: Check if tables exist
SELECT 'TABLE EXISTENCE CHECK' as check_type,
       EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'youtube_api_keys') as youtube_api_keys_exists,
       EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'youtube_channels') as youtube_channels_exists,
       EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'youtube_org_videos') as youtube_org_videos_exists;

-- Step 2: Show youtube_api_keys table structure
SELECT 'YOUTUBE API KEYS STRUCTURE' as check_type,
       column_name,
       data_type,
       is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'youtube_api_keys'
ORDER BY ordinal_position;

-- Step 3: Show youtube_channels table structure
SELECT 'YOUTUBE CHANNELS STRUCTURE' as check_type,
       column_name,
       data_type,
       is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'youtube_channels'
ORDER BY ordinal_position;

-- Step 4: Basic counts (using only confirmed columns)
SELECT 'BASIC COUNTS' as check_type,
       (SELECT COUNT(*) FROM youtube_api_keys) as total_api_keys,
       (SELECT COUNT(*) FROM youtube_channels) as total_channels,
       (SELECT COUNT(*) FROM youtube_org_videos) as total_videos;

-- Step 5: Check for valid API keys (only uses api_key column)
SELECT 'VALID API KEYS' as check_type,
       COUNT(*) as valid_format_keys
FROM youtube_api_keys
WHERE api_key LIKE 'AIza%';

-- Step 6: Show sample data (only uses basic columns)
SELECT 'SAMPLE API KEYS' as check_type,
       id,
       LEFT(api_key, 10) || '...' as key_preview
FROM youtube_api_keys
LIMIT 3;

-- Step 7: Show sample channels (only uses basic columns)
SELECT 'SAMPLE CHANNELS' as check_type,
       channel_id,
       channel_name
FROM youtube_channels
LIMIT 3;

-- Step 8: Show sample videos (only uses basic columns)
SELECT 'SAMPLE VIDEOS' as check_type,
       video_id
FROM youtube_org_videos
LIMIT 3;

-- Step 9: Manual testing instructions
SELECT 'MANUAL TESTING INSTRUCTIONS' as check_type,
       '1. Go to Supabase Dashboard > Edge Functions' as step1,
       '2. Find process-historical-videos function' as step2,
       '3. Click "Invoke" button' as step3,
       '4. Use sample payload below' as step4;

-- Step 10: Sample payload for manual testing
SELECT 'SAMPLE PAYLOAD FOR MANUAL TEST' as check_type,
       json_build_object(
         'channel_id', (SELECT channel_id FROM youtube_channels LIMIT 1),
         'user_id', '65517b9b-945c-4a94-8f99-e6bc2f57f511',
         'time_range_days', 90,
         'channel_name', (SELECT channel_name FROM youtube_channels LIMIT 1),
         'debugMode', true
       ) as test_payload;
