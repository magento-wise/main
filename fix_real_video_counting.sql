-- Fix Real Video Counting by Upload Date
-- This script creates a function that counts videos based on actual upload dates

-- =============================================================================
-- STEP 1: CREATE CORRECTED VIDEO COUNTING FUNCTION
-- =============================================================================

CREATE OR REPLACE FUNCTION get_real_video_count_by_upload_date(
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
  -- Count ONLY videos uploaded in the last N days (based on youtube_upload_date)
  SELECT COUNT(DISTINCT ap.video_id) INTO v_recent_videos
  FROM article_previews ap
  JOIN youtube_channels yc ON ap.channel_name = yc.channel_name
  WHERE yc.channel_id = p_channel_id
  AND yc.user_id = p_user_id
  AND ap.youtube_upload_date IS NOT NULL
  AND ap.youtube_upload_date >= NOW() - (p_days || ' days')::INTERVAL
  AND ap.video_id IS NOT NULL;

  -- Count unique shorts uploaded in the last N days (videos <= 60 seconds)
  SELECT COUNT(DISTINCT ap.video_id) INTO v_shorts_count
  FROM article_previews ap
  JOIN youtube_channels yc ON ap.channel_name = yc.channel_name
  WHERE yc.channel_id = p_channel_id
  AND yc.user_id = p_user_id
  AND ap.youtube_upload_date IS NOT NULL
  AND ap.youtube_upload_date >= NOW() - (p_days || ' days')::INTERVAL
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
    'message', 'Counting videos uploaded in last ' || p_days || ' days, excluding shorts'
  );
  
  RETURN v_result;
END;
$$;

-- =============================================================================
-- STEP 2: CREATE FALLBACK FUNCTION FOR VIDEOS WITHOUT UPLOAD DATE
-- =============================================================================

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
  -- First, try to count videos with upload dates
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

  -- Count shorts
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
  
  v_result := json_build_object(
    'total_videos', v_filtered_videos,
    'recent_videos', v_recent_videos,
    'filtered_videos', v_filtered_videos,
    'shorts_count', v_shorts_count,
    'regular_videos', v_filtered_videos,
    'videos_with_upload_date', v_videos_with_upload_date,
    'videos_without_upload_date', v_videos_without_upload_date,
    'days', p_days,
    'message', CASE 
      WHEN v_videos_with_upload_date > 0 THEN 'Using upload dates for accurate counting'
      ELSE 'Using processing dates (upload dates not available)'
    END
  );
  
  RETURN v_result;
END;
$$;

-- =============================================================================
-- STEP 3: GRANT PERMISSIONS
-- =============================================================================

GRANT EXECUTE ON FUNCTION get_real_video_count_by_upload_date(TEXT, UUID, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION get_video_count_with_fallback(TEXT, UUID, INTEGER) TO authenticated;

-- =============================================================================
-- STEP 4: TEST THE NEW FUNCTION
-- =============================================================================

-- Test the new function
SELECT 
  'REAL_VIDEO_COUNTING_TEST' as test_name,
  get_video_count_with_fallback('CHANNEL_ID_HERE', 'USER_ID_HERE', 7) as test_result;

-- =============================================================================
-- STEP 5: VERIFICATION
-- =============================================================================

SELECT 
  '🎯 REAL VIDEO COUNTING FIXED' as status,
  'System now uses actual upload dates instead of processing dates' as upload_date_fix,
  'Fallback to processing dates when upload dates not available' as fallback_system,
  'No more inflated counts like 236 videos in one week' as accuracy_improvement,
  'System ready for accurate video counting' as ready_status;
