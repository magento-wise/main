-- Fix get_video_count_with_fallback Function
-- This migration fixes the function to return JSON and match frontend expectations

-- Drop the existing function first (if it exists with wrong return type)
DROP FUNCTION IF EXISTS get_video_count_with_fallback(TEXT, UUID, INTEGER);

-- Create the function with correct return type (JSON)
CREATE OR REPLACE FUNCTION get_video_count_with_fallback(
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
  v_result JSON;
BEGIN
  -- Count videos from article_previews
  SELECT COUNT(DISTINCT video_id) INTO v_recent_videos
  FROM article_previews
  WHERE channel_name IN (
    SELECT channel_name
    FROM youtube_channels
    WHERE channel_id = p_channel_id
    AND user_id = p_user_id
  )
  AND created_at >= NOW() - (p_days || ' days')::INTERVAL;

  v_filtered_videos := v_recent_videos;

  v_result := json_build_object(
    'total_videos', v_filtered_videos,
    'recent_videos', v_recent_videos,
    'filtered_videos', v_filtered_videos
  );

  RETURN v_result;
END;
$$;

-- Grant permissions
GRANT EXECUTE ON FUNCTION get_video_count_with_fallback(TEXT, UUID, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION get_video_count_with_fallback(TEXT, UUID, INTEGER) TO service_role;
