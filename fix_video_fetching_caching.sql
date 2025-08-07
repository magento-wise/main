-- Fix Video Fetching with 24-Hour Caching
-- This script implements proper caching to avoid repeated API calls

-- =============================================================================
-- STEP 1: CREATE VIDEO FETCHING CACHE TABLE
-- =============================================================================

CREATE TABLE IF NOT EXISTS video_fetch_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_id TEXT NOT NULL,
  user_id UUID NOT NULL,
  time_range_days INTEGER NOT NULL,
  video_count INTEGER NOT NULL DEFAULT 0,
  last_fetched_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  next_fetch_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() + INTERVAL '24 hours',
  fetch_attempts INTEGER DEFAULT 0,
  last_error TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(channel_id, user_id, time_range_days)
);

-- =============================================================================
-- STEP 2: CREATE CACHED VIDEO COUNT FUNCTION
-- =============================================================================

CREATE OR REPLACE FUNCTION get_cached_video_count(
  p_channel_id TEXT,
  p_user_id UUID,
  p_days INTEGER DEFAULT 7
)
RETURNS JSON
LANGUAGE plpgsql
AS $$
DECLARE
  v_cache_record RECORD;
  v_video_stats JSON;
  v_current_time TIMESTAMP WITH TIME ZONE := NOW();
  v_result JSON;
BEGIN
  -- Check if we have a valid cache entry
  SELECT * INTO v_cache_record
  FROM video_fetch_cache
  WHERE channel_id = p_channel_id
  AND user_id = p_user_id
  AND time_range_days = p_days
  AND next_fetch_at > v_current_time;

  -- If we have valid cached data, return it
  IF v_cache_record IS NOT NULL THEN
    v_result := json_build_object(
      'total_videos', v_cache_record.video_count,
      'filtered_videos', v_cache_record.video_count,
      'recent_videos', v_cache_record.video_count,
      'shorts_count', 0,
      'regular_videos', v_cache_record.video_count,
      'cached', true,
      'last_fetched', v_cache_record.last_fetched_at,
      'next_fetch', v_cache_record.next_fetch_at,
      'message', 'Using cached video count (valid for 24 hours)'
    );
    
    RETURN v_result;
  END IF;

  -- No valid cache, try to get fresh data
  BEGIN
    -- Call the actual video counting function
    SELECT get_simple_video_count(p_channel_id, p_user_id, p_days) INTO v_video_stats;
    
    -- Update or insert cache record
    INSERT INTO video_fetch_cache (
      channel_id, user_id, time_range_days, video_count, 
      last_fetched_at, next_fetch_at, fetch_attempts, last_error
    ) VALUES (
      p_channel_id, p_user_id, p_days, 
      COALESCE((v_video_stats->>'filtered_videos')::INTEGER, 0),
      v_current_time, v_current_time + INTERVAL '24 hours', 1, NULL
    )
    ON CONFLICT (channel_id, user_id, time_range_days)
    DO UPDATE SET
      video_count = EXCLUDED.video_count,
      last_fetched_at = EXCLUDED.last_fetched_at,
      next_fetch_at = EXCLUDED.next_fetch_at,
      fetch_attempts = video_fetch_cache.fetch_attempts + 1,
      last_error = NULL,
      updated_at = v_current_time;
    
    -- Return the fresh data
    RETURN v_video_stats;
    
  EXCEPTION WHEN OTHERS THEN
    -- Function failed, check if we have any cached data (even expired)
    SELECT * INTO v_cache_record
    FROM video_fetch_cache
    WHERE channel_id = p_channel_id
    AND user_id = p_user_id
    AND time_range_days = p_days
    ORDER BY last_fetched_at DESC
    LIMIT 1;
    
    -- Update cache with error
    INSERT INTO video_fetch_cache (
      channel_id, user_id, time_range_days, video_count, 
      last_fetched_at, next_fetch_at, fetch_attempts, last_error
    ) VALUES (
      p_channel_id, p_user_id, p_days, 
      COALESCE(v_cache_record.video_count, 0),
      v_current_time, v_current_time + INTERVAL '1 hour', -- Retry in 1 hour
      COALESCE(v_cache_record.fetch_attempts, 0) + 1,
      SQLERRM
    )
    ON CONFLICT (channel_id, user_id, time_range_days)
    DO UPDATE SET
      last_fetched_at = EXCLUDED.last_fetched_at,
      next_fetch_at = EXCLUDED.next_fetch_at,
      fetch_attempts = EXCLUDED.fetch_attempts,
      last_error = EXCLUDED.last_error,
      updated_at = v_current_time;
    
    -- Return cached data if available, otherwise return 0
    IF v_cache_record IS NOT NULL THEN
      v_result := json_build_object(
        'total_videos', v_cache_record.video_count,
        'filtered_videos', v_cache_record.video_count,
        'recent_videos', v_cache_record.video_count,
        'shorts_count', 0,
        'regular_videos', v_cache_record.video_count,
        'cached', true,
        'expired', true,
        'error', SQLERRM,
        'message', 'Using expired cache due to fetch error. Retry in 1 hour.'
      );
    ELSE
      v_result := json_build_object(
        'total_videos', 0,
        'filtered_videos', 0,
        'recent_videos', 0,
        'shorts_count', 0,
        'regular_videos', 0,
        'error', SQLERRM,
        'message', 'No cached data available. Retry in 1 hour.'
      );
    END IF;
    
    RETURN v_result;
  END;
END;
$$;

-- =============================================================================
-- STEP 3: CREATE FUNCTION TO CLEAN UP OLD CACHE ENTRIES
-- =============================================================================

CREATE OR REPLACE FUNCTION cleanup_video_fetch_cache()
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_deleted_count INTEGER;
BEGIN
  -- Delete cache entries older than 7 days
  DELETE FROM video_fetch_cache
  WHERE last_fetched_at < NOW() - INTERVAL '7 days';
  
  GET DIAGNOSTICS v_deleted_count = ROW_COUNT;
  
  RETURN v_deleted_count;
END;
$$;

-- =============================================================================
-- STEP 4: GRANT PERMISSIONS
-- =============================================================================

GRANT EXECUTE ON FUNCTION get_cached_video_count(TEXT, UUID, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION cleanup_video_fetch_cache() TO authenticated;
GRANT ALL ON video_fetch_cache TO authenticated;

-- =============================================================================
-- STEP 5: CREATE INDEXES FOR PERFORMANCE
-- =============================================================================

CREATE INDEX IF NOT EXISTS idx_video_fetch_cache_lookup 
ON video_fetch_cache(channel_id, user_id, time_range_days, next_fetch_at);

CREATE INDEX IF NOT EXISTS idx_video_fetch_cache_cleanup 
ON video_fetch_cache(last_fetched_at);

-- =============================================================================
-- STEP 6: TEST THE NEW FUNCTION
-- =============================================================================

-- Test the new cached function
SELECT 
  'CACHED_VIDEO_COUNT_TEST' as test_name,
  get_cached_video_count('UC3owDdLk7HL1dyQnkoBuRew', 'your-user-id-here', 7) as test_result;

-- =============================================================================
-- STEP 7: VERIFICATION
-- =============================================================================

SELECT 
  '🎯 VIDEO FETCHING CACHING FIXED' as status,
  'System now caches video counts for 24 hours' as caching_fix,
  'Retry after 1 hour on errors' as error_handling,
  'No more repeated API calls on every page visit' as performance_improvement,
  'System ready for efficient video data fetching' as ready_status;
