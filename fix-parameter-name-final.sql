-- Final Fix: Ensure Function Parameter Names Match Frontend Expectations
-- The frontend is calling with 'p_days' but function still has 'p_days_back'

-- STEP 1: DROP THE EXISTING FUNCTION COMPLETELY
DROP FUNCTION IF EXISTS get_video_count_with_fallback(TEXT, INTEGER, UUID);
DROP FUNCTION IF EXISTS get_video_count_with_fallback(TEXT, UUID, INTEGER);

-- STEP 2: CREATE FUNCTION WITH EXACT PARAMETER NAMES FRONTEND EXPECTS
CREATE OR REPLACE FUNCTION get_video_count_with_fallback(
    p_channel_id TEXT,
    p_days INTEGER DEFAULT 7,  -- EXACTLY what frontend calls
    p_user_id UUID
)
RETURNS TABLE(
    total_videos INTEGER,
    short_videos INTEGER,
    long_videos INTEGER,
    total_duration_seconds INTEGER,
    avg_duration_seconds INTEGER
)
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN QUERY
    WITH video_stats AS (
        SELECT 
            COUNT(*) as total_count,
            COUNT(CASE WHEN parse_duration_to_seconds(video_duration) <= 60 THEN 1 END) as short_count,
            COUNT(CASE WHEN parse_duration_to_seconds(video_duration) > 60 THEN 1 END) as long_count,
            COALESCE(SUM(parse_duration_to_seconds(video_duration)), 0) as total_duration,
            COALESCE(AVG(parse_duration_to_seconds(video_duration)), 0) as avg_duration
        FROM article_previews ap
        WHERE ap.channel_id = p_channel_id
        AND ap.user_id = p_user_id
        AND ap.created_at >= NOW() - INTERVAL '1 day' * p_days
        AND ap.video_duration IS NOT NULL
        AND ap.video_duration != ''
    )
    SELECT 
        COALESCE(vs.total_count, 0)::INTEGER,
        COALESCE(vs.short_count, 0)::INTEGER,
        COALESCE(vs.long_count, 0)::INTEGER,
        COALESCE(vs.total_duration, 0)::INTEGER,
        COALESCE(vs.avg_duration, 0)::INTEGER
    FROM video_stats vs;
    
    -- If no results found, return zeros
    IF NOT FOUND THEN
        RETURN QUERY SELECT 0, 0, 0, 0, 0;
    END IF;
END;
$$;

-- STEP 3: GRANT PERMISSIONS
GRANT EXECUTE ON FUNCTION get_video_count_with_fallback(TEXT, INTEGER, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_video_count_with_fallback(TEXT, INTEGER, UUID) TO service_role;

-- STEP 4: VERIFY FUNCTION PARAMETERS
SELECT 
    parameter_name,
    ordinal_position,
    parameter_default,
    data_type
FROM information_schema.parameters 
WHERE specific_name = 'get_video_count_with_fallback'
AND routine_schema = 'public'
ORDER BY ordinal_position;

-- STEP 5: TEST THE FUNCTION
SELECT * FROM get_video_count_with_fallback('test_channel', 7, '00000000-0000-0000-0000-000000000000'::UUID);
