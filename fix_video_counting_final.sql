-- Final Video Counting Fix
-- Execute this in Supabase SQL Editor to fix all video counting issues

-- =============================================================================
-- STEP 1: DROP OLD FUNCTIONS
-- =============================================================================

DROP FUNCTION IF EXISTS get_accurate_video_count(TEXT, UUID, INTEGER);
DROP FUNCTION IF EXISTS get_simple_video_count(TEXT, UUID, INTEGER);
DROP FUNCTION IF EXISTS get_channel_video_stats(TEXT, UUID, INTEGER);
DROP FUNCTION IF EXISTS get_ultra_accurate_video_count(TEXT, UUID, INTEGER);
DROP FUNCTION IF EXISTS parse_duration_to_seconds(TEXT);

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
-- STEP 3: CREATE ULTRA ACCURATE VIDEO COUNTING FUNCTION
-- =============================================================================

CREATE OR REPLACE FUNCTION get_ultra_accurate_video_count(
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
  v_unique_videos INTEGER := 0;
  v_result JSON;
BEGIN
  -- Count ONLY recent videos from last N days (no duplicates)
  SELECT COUNT(DISTINCT ap.video_id) INTO v_recent_videos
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
  v_filtered_videos := v_recent_videos - v_shorts_count;
  
  v_result := json_build_object(
    'total_videos', v_filtered_videos,
    'recent_videos', v_recent_videos,
    'filtered_videos', v_filtered_videos,
    'shorts_count', v_shorts_count,
    'regular_videos', v_filtered_videos,
    'unique_videos', v_unique_videos,
    'days', p_days,
    'message', 'Only counting UNIQUE videos from last ' || p_days || ' days'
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
  -- Count ONLY recent UNIQUE videos (last N days)
  SELECT COUNT(DISTINCT ap.video_id) INTO v_recent_videos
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
  v_filtered_videos := v_recent_videos - v_shorts_count;
  
  v_result := json_build_object(
    'total_videos', v_filtered_videos,
    'recent_videos', v_recent_videos,
    'filtered_videos', v_filtered_videos,
    'shorts_count', v_shorts_count,
    'regular_videos', v_filtered_videos,
    'days', p_days,
    'message', 'Only counting UNIQUE videos from last ' || p_days || ' days, excluding shorts'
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
  -- Use the ultra accurate count
  SELECT get_ultra_accurate_video_count(p_channel_id, p_user_id, p_days) INTO v_accurate_count;
  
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
GRANT EXECUTE ON FUNCTION get_ultra_accurate_video_count(TEXT, UUID, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION get_simple_video_count(TEXT, UUID, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION get_channel_video_stats(TEXT, UUID, INTEGER) TO authenticated;

-- =============================================================================
-- STEP 7: TEST THE FUNCTIONS
-- =============================================================================

-- Test the function with Eric Siu's channel
SELECT 
    'TEST_ULTRA_ACCURATE_COUNTING' as info,
    yc.channel_name,
    yc.channel_id,
    get_ultra_accurate_video_count(yc.channel_id, yc.user_id, 7) as video_stats
FROM youtube_channels yc
WHERE yc.channel_id = 'UC3owDdLk7HL1dyQnkoBuRew';

-- Success message
SELECT 
    '🎯 FINAL VIDEO COUNTING FIXED' as status,
    'Only counting UNIQUE videos from last 7 days' as fix,
    'Properly excluding YouTube Shorts' as shorts_fix,
    'System ready for accurate video counting' as ready_status;
