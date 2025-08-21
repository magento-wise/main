-- Debug Video Counting for Eric Siu's Channel
-- Run this in Supabase SQL Editor to see what's happening

-- =============================================================================
-- STEP 1: CHECK THE CHANNEL DATA
-- =============================================================================

SELECT 
    'CHANNEL INFO' as info,
    yc.channel_name,
    yc.channel_id,
    yc.user_id,
    yc.created_at
FROM youtube_channels yc 
WHERE yc.channel_id = 'UC3owDdLk7HL1dyQnkoBuRew';

-- =============================================================================
-- STEP 2: CHECK ARTICLE_PREVIEWS DATA
-- =============================================================================

-- Count all article_previews for this channel
SELECT 
    'TOTAL ARTICLE_PREVIEWS' as info,
    COUNT(*) as total_count,
    COUNT(CASE WHEN created_at >= NOW() - INTERVAL '7 days' THEN 1 END) as last_7_days,
    COUNT(CASE WHEN created_at >= NOW() - INTERVAL '1 day' THEN 1 END) as last_1_day,
    MIN(created_at) as earliest_date,
    MAX(created_at) as latest_date
FROM article_previews ap
JOIN youtube_channels yc ON ap.channel_name = yc.channel_name
WHERE yc.channel_id = 'UC3owDdLk7HL1dyQnkoBuRew';

-- =============================================================================
-- STEP 3: CHECK RECENT VIDEOS ONLY
-- =============================================================================

-- Show recent videos (last 7 days)
SELECT 
    'RECENT VIDEOS (LAST 7 DAYS)' as info,
    ap.video_id,
    ap.video_title,
    ap.created_at,
    ap.video_duration,
    parse_duration_to_seconds(ap.video_duration) as duration_seconds
FROM article_previews ap
JOIN youtube_channels yc ON ap.channel_name = yc.channel_name
WHERE yc.channel_id = 'UC3owDdLk7HL1dyQnkoBuRew'
AND ap.created_at >= NOW() - INTERVAL '7 days'
ORDER BY ap.created_at DESC;

-- =============================================================================
-- STEP 4: TEST THE CURRENT FUNCTION
-- =============================================================================

-- Test the current function
SELECT 
    'CURRENT FUNCTION RESULT' as info,
    get_simple_video_count('UC3owDdLk7HL1dyQnkoBuRew', 
                          (SELECT user_id FROM youtube_channels WHERE channel_id = 'UC3owDdLk7HL1dyQnkoBuRew'), 
                          7) as result;

-- =============================================================================
-- STEP 5: CHECK FOR DUPLICATES
-- =============================================================================

-- Check for duplicate video_ids
SELECT 
    'DUPLICATE VIDEOS' as info,
    ap.video_id,
    COUNT(*) as duplicate_count,
    MIN(ap.created_at) as first_created,
    MAX(ap.created_at) as last_created
FROM article_previews ap
JOIN youtube_channels yc ON ap.channel_name = yc.channel_name
WHERE yc.channel_id = 'UC3owDdLk7HL1dyQnkoBuRew'
GROUP BY ap.video_id
HAVING COUNT(*) > 1
ORDER BY duplicate_count DESC
LIMIT 10;
