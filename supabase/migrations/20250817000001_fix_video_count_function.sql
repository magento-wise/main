-- Fix get_video_count_with_fallback function to use youtube_upload_date instead of created_at
-- This ensures we count videos uploaded in the specified time range, not processed in that time range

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
  v_shorts_count INTEGER := 0;
  v_videos_with_upload_date INTEGER := 0;
  v_videos_without_upload_date INTEGER := 0;
  v_result JSON;
BEGIN
  -- First, try to count videos with upload dates (using youtube_upload_date for actual upload time)
  SELECT COUNT(DISTINCT ap.video_id) INTO v_videos_with_upload_date
  FROM article_previews ap
  JOIN youtube_channels yc ON ap.channel_name = yc.channel_name
  WHERE yc.channel_id = p_channel_id
  AND yc.user_id = p_user_id
  AND ap.youtube_upload_date IS NOT NULL
  AND ap.youtube_upload_date >= NOW() - (p_days || ' days')::INTERVAL
  AND ap.video_id IS NOT NULL;

  -- If no videos with upload dates, fall back to created_at (processing date)
  IF v_videos_with_upload_date = 0 THEN
    SELECT COUNT(DISTINCT ap.video_id) INTO v_videos_without_upload_date
    FROM article_previews ap
    JOIN youtube_channels yc ON ap.channel_name = yc.channel_name
    WHERE yc.channel_id = p_channel_id
    AND yc.user_id = p_user_id
    AND (ap.youtube_upload_date IS NULL OR ap.youtube_upload_date < NOW() - (p_days || ' days')::INTERVAL)
    AND ap.created_at >= NOW() - (p_days || ' days')::INTERVAL
    AND ap.video_id IS NOT NULL;
    
    v_recent_videos := v_videos_without_upload_date;
  ELSE
    v_recent_videos := v_videos_with_upload_date;
  END IF;

  -- Count shorts (videos <= 60 seconds) using the same date filtering logic
  SELECT COUNT(DISTINCT ap.video_id) INTO v_shorts_count
  FROM article_previews ap
  JOIN youtube_channels yc ON ap.channel_name = yc.channel_name
  WHERE yc.channel_id = p_channel_id
  AND yc.user_id = p_user_id
  AND ap.video_id IS NOT NULL
  AND ap.video_duration IS NOT NULL
  AND parse_duration_to_seconds(ap.video_duration) <= 60
  AND (
    (ap.youtube_upload_date IS NOT NULL AND ap.youtube_upload_date >= NOW() - (p_days || ' days')::INTERVAL)
    OR 
    (ap.youtube_upload_date IS NULL AND ap.created_at >= NOW() - (p_days || ' days')::INTERVAL)
  );

  -- Regular videos = total - shorts
  v_filtered_videos := v_recent_videos - v_shorts_count;
  
  -- Build result object
  v_result := json_build_object(
    'total_videos', v_filtered_videos,
    'recent_videos', v_recent_videos,
    'filtered_videos', v_filtered_videos,
    'shorts_count', v_shorts_count,
    'regular_videos', v_filtered_videos,
    'videos_with_upload_date', v_videos_with_upload_date,
    'videos_without_upload_date', v_videos_without_upload_date,
    'days', p_days,
    'channel_id', p_channel_id,
    'source', 'article_previews',
    'message', CASE 
      WHEN v_videos_with_upload_date > 0 THEN 'Using upload dates for accurate counting'
      ELSE 'Using processing dates (upload dates not available)'
    END
  );
  
  RETURN v_result;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION get_video_count_with_fallback(TEXT, UUID, INTEGER) TO authenticated;

-- Add comment explaining the fix
COMMENT ON FUNCTION get_video_count_with_fallback(TEXT, UUID, INTEGER) IS 'Fixed function that counts videos by youtube_upload_date instead of created_at for accurate time-based filtering';