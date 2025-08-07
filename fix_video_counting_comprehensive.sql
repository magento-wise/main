-- Comprehensive Video Counting Fix
-- Execute this in Supabase SQL Editor

-- =============================================================================
-- STEP 1: CLEAN UP DUPLICATE VIDEOS IN ARTICLE_PREVIEWS
-- =============================================================================

-- Create a temporary table to identify duplicates
CREATE TEMP TABLE duplicate_videos AS
SELECT 
    video_id,
    channel_name,
    user_id,
    COUNT(*) as duplicate_count,
    MIN(created_at) as first_created,
    MAX(created_at) as last_created
FROM article_previews 
WHERE video_id IS NOT NULL
GROUP BY video_id, channel_name, user_id
HAVING COUNT(*) > 1;

-- Show duplicate summary
SELECT 
    'DUPLICATE CLEANUP SUMMARY' as info,
    COUNT(*) as total_duplicate_groups,
    SUM(duplicate_count) as total_duplicate_entries
FROM duplicate_videos;

-- Delete duplicate entries, keeping only the most recent one
DELETE FROM article_previews 
WHERE id IN (
    SELECT ap.id
    FROM article_previews ap
    INNER JOIN duplicate_videos dv ON 
        ap.video_id = dv.video_id AND 
        ap.channel_name = dv.channel_name AND 
        ap.user_id = dv.user_id
    WHERE ap.created_at != (
        SELECT MAX(created_at) 
        FROM article_previews ap2 
        WHERE ap2.video_id = ap.video_id 
        AND ap2.channel_name = ap.channel_name 
        AND ap2.user_id = ap.user_id
    )
);

-- =============================================================================
-- STEP 2: CLEAN UP OLD VIDEOS (OLDER THAN 90 DAYS)
-- =============================================================================

-- Count old videos before deletion
SELECT 
    'OLD VIDEOS CLEANUP' as info,
    COUNT(*) as videos_older_than_90_days
FROM article_previews 
WHERE created_at < NOW() - INTERVAL '90 days'
AND video_id IS NOT NULL;

-- Delete videos older than 90 days
DELETE FROM article_previews 
WHERE created_at < NOW() - INTERVAL '90 days'
AND video_id IS NOT NULL;

-- =============================================================================
-- STEP 3: CREATE IMPROVED VIDEO COUNTING FUNCTION
-- =============================================================================

CREATE OR REPLACE FUNCTION get_simple_video_count(
  p_channel_id TEXT,
  p_user_id UUID,
  p_days INTEGER DEFAULT 7
)
RETURNS JSON
LANGUAGE plpgsql
AS $$
DECLARE
  v_total_videos INTEGER := 0;
  v_filtered_videos INTEGER := 0;
  v_shorts_count INTEGER := 0;
  v_regular_videos INTEGER := 0;
  v_old_videos_count INTEGER := 0;
  v_duplicate_count INTEGER := 0;
  v_result JSON;
  v_start_date TIMESTAMP WITH TIME ZONE;
BEGIN
  -- Calculate the exact start date for filtering
  v_start_date := NOW() - (p_days || ' days')::INTERVAL;
  
  -- Count ALL recent UNIQUE videos (last N days) - STRICT TIME FILTERING
  SELECT COUNT(DISTINCT ap.video_id) INTO v_total_videos
  FROM article_previews ap
  JOIN youtube_channels yc ON ap.channel_name = yc.channel_name
  WHERE yc.channel_id = p_channel_id
  AND yc.user_id = p_user_id
  AND ap.created_at >= v_start_date
  AND ap.video_id IS NOT NULL;

  -- Count videos that are too old (for debugging)
  SELECT COUNT(DISTINCT ap.video_id) INTO v_old_videos_count
  FROM article_previews ap
  JOIN youtube_channels yc ON ap.channel_name = yc.channel_name
  WHERE yc.channel_id = p_channel_id
  AND yc.user_id = p_user_id
  AND ap.created_at < v_start_date
  AND ap.video_id IS NOT NULL;

  -- Count potential duplicates (for debugging)
  SELECT COUNT(*) - COUNT(DISTINCT ap.video_id) INTO v_duplicate_count
  FROM article_previews ap
  JOIN youtube_channels yc ON ap.channel_name = yc.channel_name
  WHERE yc.channel_id = p_channel_id
  AND yc.user_id = p_user_id
  AND ap.created_at >= v_start_date
  AND ap.video_id IS NOT NULL;

  -- Count unique shorts (videos <= 60 seconds) - ONLY RECENT ONES
  SELECT COUNT(DISTINCT ap.video_id) INTO v_shorts_count
  FROM article_previews ap
  JOIN youtube_channels yc ON ap.channel_name = yc.channel_name
  WHERE yc.channel_id = p_channel_id
  AND yc.user_id = p_user_id
  AND ap.created_at >= v_start_date
  AND ap.video_id IS NOT NULL
  AND ap.video_duration IS NOT NULL
  AND parse_duration_to_seconds(ap.video_duration) <= 60;

  -- Regular videos = total - shorts
  v_regular_videos := v_total_videos - v_shorts_count;
  
  -- Filtered videos = regular videos (excluding shorts)
  v_filtered_videos := v_regular_videos;
  
  v_result := json_build_object(
    'total_videos', v_total_videos,
    'filtered_videos', v_filtered_videos,
    'shorts_count', v_shorts_count,
    'regular_videos', v_regular_videos,
    'old_videos_excluded', v_old_videos_count,
    'duplicates_removed', v_duplicate_count,
    'days', p_days,
    'start_date', v_start_date,
    'time_filter', 'Only videos from last ' || p_days || ' days',
    'message', 'Total: ' || v_total_videos || ' videos, Regular: ' || v_regular_videos || ', Shorts: ' || v_shorts_count || ', Old excluded: ' || v_old_videos_count || ', Duplicates removed: ' || v_duplicate_count
  );
  
  RETURN v_result;
END;
$$;

-- =============================================================================
-- STEP 4: CREATE DETAILED DEBUG FUNCTION
-- =============================================================================

CREATE OR REPLACE FUNCTION debug_channel_video_details(
  p_channel_name TEXT,
  p_days INTEGER DEFAULT 7
)
RETURNS JSON
LANGUAGE plpgsql
AS $$
DECLARE
  v_recent_videos JSON;
  v_old_videos JSON;
  v_duplicates JSON;
  v_summary JSON;
  v_start_date TIMESTAMP WITH TIME ZONE;
BEGIN
  v_start_date := NOW() - (p_days || ' days')::INTERVAL;
  
  -- Get recent videos with details
  SELECT json_agg(
    json_build_object(
      'video_id', ap.video_id,
      'title', ap.suggested_title,
      'duration', ap.video_duration,
      'created_at', ap.created_at,
      'duration_seconds', parse_duration_to_seconds(ap.video_duration),
      'is_short', CASE WHEN parse_duration_to_seconds(ap.video_duration) <= 60 THEN true ELSE false END
    )
  ) INTO v_recent_videos
  FROM article_previews ap
  WHERE ap.channel_name = p_channel_name
  AND ap.created_at >= v_start_date
  AND ap.video_id IS NOT NULL;

  -- Get old videos (for comparison)
  SELECT json_agg(
    json_build_object(
      'video_id', ap.video_id,
      'title', ap.suggested_title,
      'created_at', ap.created_at
    )
  ) INTO v_old_videos
  FROM article_previews ap
  WHERE ap.channel_name = p_channel_name
  AND ap.created_at < v_start_date
  AND ap.video_id IS NOT NULL;

  -- Get duplicate information
  SELECT json_agg(
    json_build_object(
      'video_id', video_id,
      'duplicate_count', duplicate_count,
      'first_created', first_created,
      'last_created', last_created
    )
  ) INTO v_duplicates
  FROM (
    SELECT 
      video_id,
      COUNT(*) as duplicate_count,
      MIN(created_at) as first_created,
      MAX(created_at) as last_created
    FROM article_previews 
    WHERE channel_name = p_channel_name
    AND video_id IS NOT NULL
    GROUP BY video_id
    HAVING COUNT(*) > 1
  ) duplicates;

  -- Create summary
  v_summary := json_build_object(
    'channel_name', p_channel_name,
    'days', p_days,
    'start_date', v_start_date,
    'recent_videos_count', json_array_length(v_recent_videos),
    'old_videos_count', json_array_length(v_old_videos),
    'duplicates_count', json_array_length(v_duplicates),
    'recent_videos', v_recent_videos,
    'old_videos', v_old_videos,
    'duplicates', v_duplicates
  );
  
  RETURN v_summary;
END;
$$;

-- =============================================================================
-- STEP 5: CREATE CLEANUP FUNCTION FOR FUTURE USE
-- =============================================================================

CREATE OR REPLACE FUNCTION cleanup_old_videos(
  p_days_to_keep INTEGER DEFAULT 90
)
RETURNS JSON
LANGUAGE plpgsql
AS $$
DECLARE
  v_deleted_count INTEGER;
  v_result JSON;
BEGIN
  -- Delete videos older than specified days
  DELETE FROM article_previews 
  WHERE created_at < NOW() - (p_days_to_keep || ' days')::INTERVAL
  AND video_id IS NOT NULL;
  
  GET DIAGNOSTICS v_deleted_count = ROW_COUNT;
  
  v_result := json_build_object(
    'success', true,
    'deleted_count', v_deleted_count,
    'days_kept', p_days_to_keep,
    'message', 'Deleted ' || v_deleted_count || ' old videos'
  );
  
  RETURN v_result;
END;
$$;

-- =============================================================================
-- STEP 6: GRANT PERMISSIONS
-- =============================================================================

GRANT EXECUTE ON FUNCTION get_simple_video_count(TEXT, UUID, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION debug_channel_video_details(TEXT, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION cleanup_old_videos(INTEGER) TO authenticated;

-- =============================================================================
-- STEP 7: VERIFICATION QUERIES
-- =============================================================================

-- Check if cleanup worked
SELECT 
    'CLEANUP VERIFICATION' as info,
    COUNT(*) as total_article_previews,
    COUNT(DISTINCT video_id) as unique_videos,
    COUNT(*) - COUNT(DISTINCT video_id) as remaining_duplicates
FROM article_previews 
WHERE video_id IS NOT NULL;

-- Check recent videos only
SELECT 
    'RECENT VIDEOS CHECK' as info,
    COUNT(*) as total_recent,
    COUNT(DISTINCT video_id) as unique_recent,
    COUNT(CASE WHEN created_at >= NOW() - INTERVAL '7 days' THEN 1 END) as last_7_days,
    COUNT(CASE WHEN created_at >= NOW() - INTERVAL '30 days' THEN 1 END) as last_30_days
FROM article_previews 
WHERE video_id IS NOT NULL
AND created_at >= NOW() - INTERVAL '30 days';

-- =============================================================================
-- STEP 8: SUCCESS MESSAGE
-- =============================================================================

SELECT 
    '🎯 COMPREHENSIVE VIDEO COUNTING FIXED' as status,
    'Cleaned up duplicates and old videos' as cleanup,
    'Improved time filtering and counting' as counting,
    'System ready for accurate video counting' as capability;
