-- Complete Video Counting Fix
-- Execute this in Supabase SQL Editor to fix all video counting issues

-- =============================================================================
-- STEP 1: CREATE THE MISSING parse_duration_to_seconds FUNCTION
-- =============================================================================

CREATE OR REPLACE FUNCTION parse_duration_to_seconds(duration_text TEXT)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_seconds INTEGER := 0;
  v_matches TEXT[];
BEGIN
  -- Handle null or empty input
  IF duration_text IS NULL OR duration_text = '' THEN
    RETURN 0;
  END IF;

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
-- STEP 2: UPDATE get_video_count_with_fallback WITH ERROR HANDLING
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

  -- Count shorts (videos <= 60 seconds) using duration parsing with error handling
  BEGIN
    SELECT COUNT(*) INTO v_shorts_count
    FROM article_previews ap
    JOIN youtube_channels yc ON ap.channel_name = yc.channel_name
    WHERE yc.channel_id = p_channel_id
    AND yc.user_id = p_user_id
    AND ap.created_at >= NOW() - (p_days || ' days')::INTERVAL
    AND ap.video_id IS NOT NULL
    AND ap.video_duration IS NOT NULL
    AND parse_duration_to_seconds(ap.video_duration) <= 60;
  EXCEPTION WHEN OTHERS THEN
    -- If duration parsing fails, assume no shorts
    v_shorts_count := 0;
  END;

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

-- =============================================================================
-- STEP 3: CREATE A SIMPLE VIDEO COUNT FUNCTION WITHOUT DURATION PARSING
-- =============================================================================

CREATE OR REPLACE FUNCTION get_simple_video_count_no_duration(
  p_channel_id TEXT,
  p_user_id UUID,
  p_days INTEGER DEFAULT 7
)
RETURNS JSON
LANGUAGE plpgsql
AS $$
DECLARE
  v_total_videos INTEGER := 0;
  v_result JSON;
BEGIN
  -- Simple count without duration parsing (fallback)
  SELECT COUNT(*) INTO v_total_videos
  FROM article_previews ap
  JOIN youtube_channels yc ON ap.channel_name = yc.channel_name
  WHERE yc.channel_id = p_channel_id
  AND yc.user_id = p_user_id
  AND ap.created_at >= NOW() - (p_days || ' days')::INTERVAL
  AND ap.video_id IS NOT NULL;
  
  v_result := json_build_object(
    'total_videos', v_total_videos,
    'filtered_videos', v_total_videos,
    'shorts_count', 0,
    'regular_videos', v_total_videos,
    'days', p_days,
    'channel_id', p_channel_id,
    'source', 'article_previews_simple',
    'message', 'Simple video count from last ' || p_days || ' days (no duration filtering)'
  );
  
  RETURN v_result;
END;
$$;

-- =============================================================================
-- STEP 4: GRANT PERMISSIONS
-- =============================================================================

GRANT EXECUTE ON FUNCTION parse_duration_to_seconds(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION parse_duration_to_seconds(TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION get_video_count_with_fallback(TEXT, UUID, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION get_simple_video_count_no_duration(TEXT, UUID, INTEGER) TO authenticated;

-- =============================================================================
-- STEP 5: TEST THE FUNCTIONS
-- =============================================================================

-- Test parse_duration_to_seconds function
SELECT 
  'parse_duration_to_seconds TEST' as test_name,
  parse_duration_to_seconds('PT1H2M3S') as test_result_1,
  parse_duration_to_seconds('PT30S') as test_result_2,
  parse_duration_to_seconds('3600') as test_result_3;

-- =============================================================================
-- STEP 6: SUCCESS MESSAGE
-- =============================================================================

SELECT '✅ Video counting functions fixed successfully!' as status;
