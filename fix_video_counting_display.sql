-- Fix Video Counting Display Issues
-- Execute this in Supabase SQL Editor

-- =============================================================================
-- STEP 1: FIX THE VIDEO COUNTING FUNCTION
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
  v_result JSON;
BEGIN
  -- Count ALL recent UNIQUE videos (last N days)
  SELECT COUNT(DISTINCT ap.video_id) INTO v_total_videos
  FROM article_previews ap
  JOIN youtube_channels yc ON ap.channel_name = yc.channel_name
  WHERE yc.channel_id = p_channel_id
  AND yc.user_id = p_user_id
  AND ap.created_at >= NOW() - (p_days || ' days')::INTERVAL
  AND ap.video_id IS NOT NULL;

  -- Count unique shorts (videos <= 60 seconds)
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
    'days', p_days,
    'message', 'Total: ' || v_total_videos || ' videos, Regular: ' || v_regular_videos || ', Shorts: ' || v_shorts_count
  );
  
  RETURN v_result;
END;
$$;

-- =============================================================================
-- STEP 2: CREATE A DEBUG FUNCTION TO CHECK DATA
-- =============================================================================

CREATE OR REPLACE FUNCTION debug_channel_video_data(
  p_channel_id TEXT,
  p_user_id UUID,
  p_days INTEGER DEFAULT 7
)
RETURNS JSON
LANGUAGE plpgsql
AS $$
DECLARE
  v_total_count INTEGER := 0;
  v_recent_count INTEGER := 0;
  v_shorts_count INTEGER := 0;
  v_sample_videos JSON;
  v_result JSON;
BEGIN
  -- Get total videos for this channel
  SELECT COUNT(DISTINCT ap.video_id) INTO v_total_count
  FROM article_previews ap
  JOIN youtube_channels yc ON ap.channel_name = yc.channel_name
  WHERE yc.channel_id = p_channel_id
  AND yc.user_id = p_user_id
  AND ap.video_id IS NOT NULL;

  -- Get recent videos
  SELECT COUNT(DISTINCT ap.video_id) INTO v_recent_count
  FROM article_previews ap
  JOIN youtube_channels yc ON ap.channel_name = yc.channel_name
  WHERE yc.channel_id = p_channel_id
  AND yc.user_id = p_user_id
  AND ap.created_at >= NOW() - (p_days || ' days')::INTERVAL
  AND ap.video_id IS NOT NULL;

  -- Get shorts count
  SELECT COUNT(DISTINCT ap.video_id) INTO v_shorts_count
  FROM article_previews ap
  JOIN youtube_channels yc ON ap.channel_name = yc.channel_name
  WHERE yc.channel_id = p_channel_id
  AND yc.user_id = p_user_id
  AND ap.created_at >= NOW() - (p_days || ' days')::INTERVAL
  AND ap.video_id IS NOT NULL
  AND ap.video_duration IS NOT NULL
  AND parse_duration_to_seconds(ap.video_duration) <= 60;

  -- Get sample videos
  SELECT json_agg(
    json_build_object(
      'video_id', ap.video_id,
      'title', ap.video_title,
      'duration', ap.video_duration,
      'created_at', ap.created_at
    )
  ) INTO v_sample_videos
  FROM article_previews ap
  JOIN youtube_channels yc ON ap.channel_name = yc.channel_name
  WHERE yc.channel_id = p_channel_id
  AND yc.user_id = p_user_id
  AND ap.created_at >= NOW() - (p_days || ' days')::INTERVAL
  AND ap.video_id IS NOT NULL
  LIMIT 5;

  v_result := json_build_object(
    'channel_id', p_channel_id,
    'user_id', p_user_id,
    'days', p_days,
    'total_videos_all_time', v_total_count,
    'recent_videos', v_recent_count,
    'shorts_count', v_shorts_count,
    'regular_videos', v_recent_count - v_shorts_count,
    'sample_videos', v_sample_videos
  );
  
  RETURN v_result;
END;
$$;

-- =============================================================================
-- STEP 3: GRANT PERMISSIONS
-- =============================================================================

GRANT EXECUTE ON FUNCTION get_simple_video_count(TEXT, UUID, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION debug_channel_video_data(TEXT, UUID, INTEGER) TO authenticated;

-- =============================================================================
-- STEP 4: SUCCESS MESSAGE
-- =============================================================================

SELECT 
    '🎯 VIDEO COUNTING DISPLAY FIXED' as status,
    'Fixed get_simple_video_count function' as fix,
    'Channels should now show correct video counts' as ready_status,
    'System ready for accurate video counting' as capability;
