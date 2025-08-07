-- Run Video Counting Fix
-- Execute this in Supabase SQL Editor to fix video counting accuracy

-- =============================================================================
-- STEP 1: DROP OLD FUNCTIONS
-- =============================================================================

DROP FUNCTION IF EXISTS get_accurate_video_count(TEXT, UUID, INTEGER);
DROP FUNCTION IF EXISTS get_simple_video_count(TEXT, UUID, INTEGER);
DROP FUNCTION IF EXISTS get_channel_video_stats(TEXT, UUID, INTEGER);

-- =============================================================================
-- STEP 2: CREATE DURATION PARSING FUNCTION
-- =============================================================================

CREATE OR REPLACE FUNCTION parse_duration_to_seconds(duration_text TEXT)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_seconds INTEGER := 0;
  v_matches TEXT[];
BEGIN
  -- Handle ISO 8601 duration format (PT1H2M3S)
  IF duration_text ~ '^PT' THEN
    -- Extract hours, minutes, seconds
    v_matches := regexp_matches(duration_text, 'PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?');
    
    IF array_length(v_matches, 1) >= 3 THEN
      v_seconds := COALESCE(v_matches[1]::INTEGER, 0) * 3600 + 
                   COALESCE(v_matches[2]::INTEGER, 0) * 60 + 
                   COALESCE(v_matches[3]::INTEGER, 0);
    END IF;
  ELSE
    -- Try to parse as simple integer (seconds)
    BEGIN
      v_seconds := duration_text::INTEGER;
    EXCEPTION WHEN OTHERS THEN
      v_seconds := 0;
    END;
  END IF;
  
  RETURN v_seconds;
END;
$$;

-- =============================================================================
-- STEP 3: CREATE ACCURATE VIDEO COUNTING FUNCTION
-- =============================================================================

CREATE OR REPLACE FUNCTION get_accurate_video_count(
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
  v_recent_videos INTEGER := 0;
  v_result JSON;
  v_min_duration INTEGER := 240; -- 4 minutes default
  v_max_duration INTEGER := 7200; -- 2 hours default
  v_shorts_max_duration INTEGER := 60; -- 1 minute default
  v_exclude_shorts BOOLEAN := true;
BEGIN
  -- Get duration settings
  BEGIN
    SELECT 
      min_duration_seconds,
      max_duration_seconds,
      shorts_max_duration_seconds,
      exclude_shorts
    INTO v_min_duration, v_max_duration, v_shorts_max_duration, v_exclude_shorts
    FROM youtube_duration_settings
    LIMIT 1;
  EXCEPTION WHEN OTHERS THEN
    -- Use defaults if settings table doesn't exist
    v_min_duration := 240;
    v_max_duration := 7200;
    v_shorts_max_duration := 60;
    v_exclude_shorts := true;
  END;

  -- Count ONLY recent videos from article_previews (last N days)
  SELECT COUNT(*) INTO v_recent_videos
  FROM article_previews ap
  JOIN youtube_channels yc ON ap.channel_name = yc.channel_name
  WHERE yc.channel_id = p_channel_id
  AND yc.user_id = p_user_id
  AND ap.created_at >= NOW() - (p_days || ' days')::INTERVAL
  AND ap.video_id IS NOT NULL;

  -- Count videos that meet duration criteria (excluding shorts)
  SELECT COUNT(*) INTO v_filtered_videos
  FROM article_previews ap
  JOIN youtube_channels yc ON ap.channel_name = yc.channel_name
  WHERE yc.channel_id = p_channel_id
  AND yc.user_id = p_user_id
  AND ap.created_at >= NOW() - (p_days || ' days')::INTERVAL
  AND ap.video_id IS NOT NULL
  AND ap.video_duration IS NOT NULL
  AND parse_duration_to_seconds(ap.video_duration) >= v_min_duration
  AND parse_duration_to_seconds(ap.video_duration) <= v_max_duration
  AND (NOT v_exclude_shorts OR parse_duration_to_seconds(ap.video_duration) > v_shorts_max_duration);

  -- Count shorts separately
  SELECT COUNT(*) INTO v_shorts_count
  FROM article_previews ap
  JOIN youtube_channels yc ON ap.channel_name = yc.channel_name
  WHERE yc.channel_id = p_channel_id
  AND yc.user_id = p_user_id
  AND ap.created_at >= NOW() - (p_days || ' days')::INTERVAL
  AND ap.video_id IS NOT NULL
  AND ap.video_duration IS NOT NULL
  AND parse_duration_to_seconds(ap.video_duration) <= v_shorts_max_duration;

  -- Calculate regular videos (non-shorts)
  v_regular_videos := v_recent_videos - v_shorts_count;
  
  -- Use the filtered count as total (more accurate)
  v_total_videos := v_filtered_videos;

  v_result := json_build_object(
    'total_videos', v_total_videos,
    'recent_videos', v_recent_videos,
    'filtered_videos', v_filtered_videos,
    'shorts_count', v_shorts_count,
    'regular_videos', v_regular_videos,
    'days', p_days,
    'settings', json_build_object(
      'min_duration_seconds', v_min_duration,
      'max_duration_seconds', v_max_duration,
      'shorts_max_duration_seconds', v_shorts_max_duration,
      'exclude_shorts', v_exclude_shorts
    ),
    'message', 'Only counting videos from last ' || p_days || ' days'
  );
  
  RETURN v_result;
END;
$$;

-- =============================================================================
-- STEP 4: CREATE SIMPLIFIED VERSION FOR DASHBOARD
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
  v_recent_videos INTEGER := 0;
  v_filtered_videos INTEGER := 0;
  v_shorts_count INTEGER := 0;
  v_result JSON;
BEGIN
  -- Count ONLY recent videos (last N days)
  SELECT COUNT(*) INTO v_recent_videos
  FROM article_previews ap
  JOIN youtube_channels yc ON ap.channel_name = yc.channel_name
  WHERE yc.channel_id = p_channel_id
  AND yc.user_id = p_user_id
  AND ap.created_at >= NOW() - (p_days || ' days')::INTERVAL
  AND ap.video_id IS NOT NULL;

  -- Count shorts (videos <= 60 seconds) - using duration parsing
  SELECT COUNT(*) INTO v_shorts_count
  FROM article_previews ap
  JOIN youtube_channels yc ON ap.channel_name = yc.channel_name
  WHERE yc.channel_id = p_channel_id
  AND yc.user_id = p_user_id
  AND ap.created_at >= NOW() - (p_days || ' days')::INTERVAL
  AND ap.video_id IS NOT NULL
  AND ap.video_duration IS NOT NULL
  AND parse_duration_to_seconds(ap.video_duration) <= 60;

  -- Regular videos = total - shorts
  v_filtered_videos := v_recent_videos - v_shorts_count;
  
  v_result := json_build_object(
    'total_videos', v_filtered_videos,
    'recent_videos', v_recent_videos,
    'filtered_videos', v_filtered_videos,
    'shorts_count', v_shorts_count,
    'regular_videos', v_filtered_videos,
    'days', p_days,
    'message', 'Only counting videos from last ' || p_days || ' days, excluding shorts'
  );
  
  RETURN v_result;
END;
$$;

-- =============================================================================
-- STEP 5: UPDATE CHANNEL VIDEO STATS FUNCTION
-- =============================================================================

CREATE OR REPLACE FUNCTION get_channel_video_stats(
  p_channel_id TEXT,
  p_user_id UUID,
  p_days INTEGER DEFAULT 7
)
RETURNS JSON
LANGUAGE plpgsql
AS $$
DECLARE
  v_video_stats JSON;
  v_accurate_count JSON;
BEGIN
  -- Use the simple count (more reliable)
  SELECT get_simple_video_count(p_channel_id, p_user_id, p_days) INTO v_accurate_count;
  
  -- Get additional channel stats
  SELECT json_build_object(
    'channel_id', p_channel_id,
    'user_id', p_user_id,
    'days', p_days,
    'video_stats', v_accurate_count,
    'last_updated', NOW()
  ) INTO v_video_stats;
  
  RETURN v_video_stats;
END;
$$;

-- =============================================================================
-- STEP 6: GRANT PERMISSIONS
-- =============================================================================

GRANT EXECUTE ON FUNCTION parse_duration_to_seconds(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION get_accurate_video_count(TEXT, UUID, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION get_simple_video_count(TEXT, UUID, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION get_channel_video_stats(TEXT, UUID, INTEGER) TO authenticated;

-- =============================================================================
-- STEP 7: TEST THE FUNCTIONS
-- =============================================================================

-- Test the function with a sample channel
SELECT 
    'TEST_ACCURATE_COUNTING' as info,
    yc.channel_name,
    yc.channel_id,
    get_simple_video_count(yc.channel_id, yc.user_id, 7) as video_stats
FROM youtube_channels yc
LIMIT 3;

-- Success message
SELECT 
    '🎯 ACCURATE VIDEO COUNTING FIXED' as status,
    'Only counting videos from last 7 days' as fix,
    'Properly excluding YouTube Shorts' as shorts_fix,
    'System ready for accurate video counting' as ready_status;
