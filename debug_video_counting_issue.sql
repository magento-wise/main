-- Debug Video Counting Issue
-- Execute this in Supabase SQL Editor to investigate the counting problem

-- =============================================================================
-- STEP 1: CHECK THE CHANNEL DATA
-- =============================================================================

-- Get all channels for debugging
SELECT 
    'ALL CHANNELS' as info,
    channel_id,
    channel_name,
    user_id,
    created_at
FROM youtube_channels 
ORDER BY created_at DESC;

-- =============================================================================
-- STEP 2: CHECK ARTICLE_PREVIEWS FOR A SPECIFIC CHANNEL
-- =============================================================================

-- Replace 'CHANNEL_NAME_HERE' with the actual channel name you're checking
-- This will show all article_previews for that channel
SELECT 
    'ARTICLE_PREVIEWS FOR CHANNEL' as info,
    id,
    video_id,
    channel_name,
    user_id,
    created_at,
    video_duration,
    suggested_title
FROM article_previews 
WHERE channel_name = 'CHANNEL_NAME_HERE'  -- Replace with actual channel name
ORDER BY created_at DESC;

-- =============================================================================
-- STEP 3: CHECK RECENT VIDEOS (LAST 7 DAYS)
-- =============================================================================

-- Count videos from last 7 days for the specific channel
SELECT 
    'RECENT VIDEOS (LAST 7 DAYS)' as info,
    COUNT(DISTINCT video_id) as total_videos,
    COUNT(DISTINCT CASE WHEN created_at >= NOW() - INTERVAL '7 days' THEN video_id END) as last_7_days,
    COUNT(DISTINCT CASE WHEN created_at >= NOW() - INTERVAL '1 day' THEN video_id END) as last_1_day,
    COUNT(DISTINCT CASE WHEN created_at >= NOW() - INTERVAL '30 days' THEN video_id END) as last_30_days
FROM article_previews 
WHERE channel_name = 'CHANNEL_NAME_HERE'  -- Replace with actual channel name
AND video_id IS NOT NULL;

-- =============================================================================
-- STEP 4: CHECK VIDEO DURATIONS
-- =============================================================================

-- Check video durations to see if shorts are being counted
SELECT 
    'VIDEO DURATIONS' as info,
    video_id,
    suggested_title,
    video_duration,
    created_at,
    CASE 
        WHEN parse_duration_to_seconds(video_duration) <= 60 THEN 'SHORT'
        WHEN parse_duration_to_seconds(video_duration) <= 480 THEN 'TOO_SHORT'
        ELSE 'REGULAR'
    END as duration_category
FROM article_previews 
WHERE channel_name = 'CHANNEL_NAME_HERE'  -- Replace with actual channel name
AND video_id IS NOT NULL
AND created_at >= NOW() - INTERVAL '7 days'
ORDER BY created_at DESC;

-- =============================================================================
-- STEP 5: TEST THE COUNTING FUNCTION
-- =============================================================================

-- Test the get_simple_video_count function for the channel
-- Replace 'CHANNEL_ID_HERE' and 'USER_ID_HERE' with actual values
SELECT 
    'FUNCTION TEST' as info,
    get_simple_video_count('CHANNEL_ID_HERE', 'USER_ID_HERE', 7) as function_result;

-- =============================================================================
-- STEP 6: CHECK FOR DUPLICATE VIDEOS
-- =============================================================================

-- Check for duplicate video_ids
SELECT 
    'DUPLICATE VIDEOS' as info,
    video_id,
    COUNT(*) as duplicate_count,
    MIN(created_at) as first_created,
    MAX(created_at) as last_created
FROM article_previews 
WHERE channel_name = 'CHANNEL_NAME_HERE'  -- Replace with actual channel name
AND video_id IS NOT NULL
GROUP BY video_id
HAVING COUNT(*) > 1
ORDER BY duplicate_count DESC;

-- =============================================================================
-- STEP 7: MANUAL COUNT VERIFICATION
-- =============================================================================

-- Manual count of recent videos (should match what the function returns)
SELECT 
    'MANUAL COUNT VERIFICATION' as info,
    'Last 7 days' as period,
    COUNT(DISTINCT video_id) as unique_videos,
    COUNT(*) as total_entries
FROM article_previews 
WHERE channel_name = 'CHANNEL_NAME_HERE'  -- Replace with actual channel name
AND video_id IS NOT NULL
AND created_at >= NOW() - INTERVAL '7 days';

-- =============================================================================
-- STEP 8: SUCCESS MESSAGE
-- =============================================================================

SELECT 
    '🔍 VIDEO COUNTING DEBUG READY' as status,
    'Replace CHANNEL_NAME_HERE with actual channel name' as instruction,
    'Run each section to investigate the counting issue' as next_step,
    'Check for duplicates, old videos, and duration filtering' as focus;
