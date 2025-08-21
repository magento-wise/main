-- Create get_video_count_with_fallback function
-- This function provides video counting with fallback logic for channels

CREATE OR REPLACE FUNCTION get_video_count_with_fallback(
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
  v_result JSON;
BEGIN
  -- Try to get videos from article_previews table (most reliable source)
  SELECT COUNT(*) INTO v_total_videos
  FROM article_previews ap
  JOIN youtube_channels yc ON ap.channel_name = yc.channel_name
  WHERE yc.channel_id = p_channel_id
  AND yc.user_id = p_user_id
  AND ap.created_at >= NOW() - (p_days || ' days')::INTERVAL
  AND ap.video_id IS NOT NULL;

  -- Count shorts (videos <= 60 seconds) using duration parsing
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
  v_filtered_videos := v_total_videos - v_shorts_count;
  
  -- Build result object
  v_result := json_build_object(
    'total_videos', v_total_videos,
    'filtered_videos', v_filtered_videos,
    'shorts_count', v_shorts_count,
    'regular_videos', v_filtered_videos,
    'days', p_days,
    'channel_id', p_channel_id,
    'source', 'article_previews',
    'message', 'Video count from last ' || p_days || ' days using article_previews data'
  );
  
  RETURN v_result;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION get_video_count_with_fallback(TEXT, UUID, INTEGER) TO authenticated;