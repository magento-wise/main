-- Fix Video Counting Accuracy
-- Execute this in Supabase SQL Editor

-- =============================================================================
-- STEP 1: CREATE MORE ACCURATE VIDEO COUNTING FUNCTION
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
  v_result JSON;
BEGIN
  -- Count ALL recent UNIQUE videos (last N days) - STRICT TIME FILTERING
  SELECT COUNT(DISTINCT ap.video_id) INTO v_total_videos
  FROM article_previews ap
  JOIN youtube_channels yc ON ap.channel_name = yc.channel_name
  WHERE yc.channel_id = p_channel_id
  AND yc.user_id = p_user_id
  AND ap.created_at >= NOW() - (p_days || ' days')::INTERVAL
  AND ap.video_id IS NOT NULL;

  -- Count videos that are too old (for debugging)
  SELECT COUNT(DISTINCT ap.video_id) INTO v_old_videos_count
  FROM article_previews ap
  JOIN youtube_channels yc ON ap.channel_name = yc.channel_name
  WHERE yc.channel_id = p_channel_id
  AND yc.user_id = p_user_id
  AND ap.created_at < NOW() - (p_days || ' days')::INTERVAL
  AND ap.video_id IS NOT NULL;

  -- Count unique shorts (videos <= 60 seconds) - ONLY RECENT ONES
  SELECT COUNT(DISTINCT ap.video_id) INTO v_shorts_count
  FROM article_previews ap
  JOIN youtube_channels yc ON ap.channel_name = yc.channel_name
  WHERE yc.channel_id = p_channel_id
  AND yc.user_id = p_user_id
  AND ap.created_at >= NOW() - (p_days || ' days')::INTERVAL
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
    'days', p_days,
    'time_filter', 'Only videos from last ' || p_days || ' days',
    'message', 'Total: ' || v_total_videos || ' videos, Regular: ' || v_regular_videos || ', Shorts: ' || v_shorts_count || ', Old excluded: ' || v_old_videos_count
  );
  
  RETURN v_result;
END;
$$;

-- =============================================================================
-- STEP 2: CREATE DEBUG FUNCTION FOR SPECIFIC CHANNEL
-- =============================================================================

CREATE OR REPLACE FUNCTION debug_channel_video_count(
  p_channel_name TEXT,
  p_days INTEGER DEFAULT 7
)
RETURNS JSON
LANGUAGE plpgsql
AS $$
DECLARE
  v_recent_videos JSON;
  v_old_videos JSON;
  v_result JSON;
BEGIN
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
  AND ap.created_at >= NOW() - (p_days || ' days')::INTERVAL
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
  AND ap.created_at < NOW() - (p_days || ' days')::INTERVAL
  AND ap.video_id IS NOT NULL;

  v_result := json_build_object(
    'channel_name', p_channel_name,
    'days', p_days,
    'recent_videos', v_recent_videos,
    'old_videos', v_old_videos,
    'recent_count', json_array_length(v_recent_videos),
    'old_count', json_array_length(v_old_videos)
  );
  
  RETURN v_result;
END;
$$;

-- =============================================================================
-- STEP 3: GRANT PERMISSIONS
-- =============================================================================

GRANT EXECUTE ON FUNCTION get_simple_video_count(TEXT, UUID, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION debug_channel_video_count(TEXT, INTEGER) TO authenticated;

-- =============================================================================
-- STEP 4: SUCCESS MESSAGE
-- =============================================================================

SELECT 
    '🎯 VIDEO COUNTING ACCURACY FIXED' as status,
    'Strict time filtering applied' as fix,
    'Only videos from selected time period will be counted' as ready_status,
    'System ready for accurate video counting' as capability;
