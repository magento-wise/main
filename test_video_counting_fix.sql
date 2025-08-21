-- Test Video Counting Fix
-- Execute this in Supabase SQL Editor to verify the fix

-- =============================================================================
-- STEP 1: TEST THE IMPROVED COUNTING FUNCTION
-- =============================================================================

-- Test with a sample channel (replace with actual channel_id and user_id)
SELECT 
    'TEST COUNTING FUNCTION' as info,
    get_simple_video_count('CHANNEL_ID_HERE', 'USER_ID_HERE', 7) as function_result;

-- =============================================================================
-- STEP 2: TEST DEBUG FUNCTION FOR SPECIFIC CHANNEL
-- =============================================================================

-- Test debug function (replace with actual channel name)
SELECT 
    'TEST DEBUG FUNCTION' as info,
    debug_channel_video_details('CHANNEL_NAME_HERE', 7) as debug_result;

-- =============================================================================
-- STEP 3: COMPARE BEFORE AND AFTER
-- =============================================================================

-- Check total videos in system
SELECT 
    'TOTAL VIDEOS IN SYSTEM' as info,
    COUNT(*) as total_entries,
    COUNT(DISTINCT video_id) as unique_videos,
    COUNT(DISTINCT channel_name) as unique_channels
FROM article_previews 
WHERE video_id IS NOT NULL;

-- Check videos by time periods
SELECT 
    'VIDEOS BY TIME PERIOD' as info,
    COUNT(CASE WHEN created_at >= NOW() - INTERVAL '1 day' THEN 1 END) as last_1_day,
    COUNT(CASE WHEN created_at >= NOW() - INTERVAL '7 days' THEN 1 END) as last_7_days,
    COUNT(CASE WHEN created_at >= NOW() - INTERVAL '30 days' THEN 1 END) as last_30_days,
    COUNT(CASE WHEN created_at >= NOW() - INTERVAL '90 days' THEN 1 END) as last_90_days
FROM article_previews 
WHERE video_id IS NOT NULL;

-- =============================================================================
-- STEP 4: CHECK FOR REMAINING DUPLICATES
-- =============================================================================

-- Check for any remaining duplicates
SELECT 
    'REMAINING DUPLICATES' as info,
    video_id,
    channel_name,
    COUNT(*) as duplicate_count
FROM article_previews 
WHERE video_id IS NOT NULL
GROUP BY video_id, channel_name
HAVING COUNT(*) > 1
ORDER BY duplicate_count DESC
LIMIT 10;

-- =============================================================================
-- STEP 5: CHECK CHANNEL-SPECIFIC DATA
-- =============================================================================

-- Get sample channel data (replace with actual channel name)
SELECT 
    'SAMPLE CHANNEL DATA' as info,
    channel_name,
    COUNT(*) as total_videos,
    COUNT(DISTINCT video_id) as unique_videos,
    COUNT(CASE WHEN created_at >= NOW() - INTERVAL '7 days' THEN 1 END) as last_7_days,
    COUNT(CASE WHEN created_at >= NOW() - INTERVAL '30 days' THEN 1 END) as last_30_days
FROM article_previews 
WHERE channel_name = 'CHANNEL_NAME_HERE'  -- Replace with actual channel name
AND video_id IS NOT NULL
GROUP BY channel_name;

-- =============================================================================
-- STEP 6: VERIFY CLEANUP RESULTS
-- =============================================================================

-- Check if old videos were cleaned up
SELECT 
    'OLD VIDEOS CHECK' as info,
    COUNT(*) as videos_older_than_90_days
FROM article_previews 
WHERE created_at < NOW() - INTERVAL '90 days'
AND video_id IS NOT NULL;

-- Check recent videos only
SELECT 
    'RECENT VIDEOS CHECK' as info,
    COUNT(*) as videos_last_30_days,
    COUNT(DISTINCT video_id) as unique_videos_last_30_days
FROM article_previews 
WHERE created_at >= NOW() - INTERVAL '30 days'
AND video_id IS NOT NULL;

-- =============================================================================
-- STEP 7: SUCCESS MESSAGE
-- =============================================================================

SELECT 
    '✅ VIDEO COUNTING TEST COMPLETE' as status,
    'Replace CHANNEL_ID_HERE and USER_ID_HERE with actual values' as instruction,
    'Check the results to verify the fix worked' as next_step,
    'The channel should now show accurate video counts' as expected_result;
