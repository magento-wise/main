-- Fix Missing Database Functions
-- This migration creates the missing functions that are causing channel errors

-- STEP 1: CREATE parse_duration_to_seconds FUNCTION
CREATE OR REPLACE FUNCTION parse_duration_to_seconds(duration_text TEXT)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
    result INTEGER := 0;
    hours INTEGER := 0;
    minutes INTEGER := 0;
    seconds INTEGER := 0;
BEGIN
    -- Handle ISO 8601 duration format (PT1H2M3S)
    IF duration_text LIKE 'PT%' THEN
        -- Extract hours
        IF duration_text ~ '(\d+)H' THEN
            hours := (regexp_match(duration_text, '(\d+)H'))[1]::INTEGER;
        END IF;
        
        -- Extract minutes
        IF duration_text ~ '(\d+)M' THEN
            minutes := (regexp_match(duration_text, '(\d+)M'))[1]::INTEGER;
        END IF;
        
        -- Extract seconds
        IF duration_text ~ '(\d+)S' THEN
            seconds := (regexp_match(duration_text, '(\d+)S'))[1]::INTEGER;
        END IF;
        
        result := hours * 3600 + minutes * 60 + seconds;
    ELSE
        -- Handle plain number (assume seconds)
        BEGIN
            result := duration_text::INTEGER;
        EXCEPTION
            WHEN OTHERS THEN
                result := 0;
        END;
    END IF;
    
    RETURN result;
END;
$$;

-- STEP 2: CREATE get_video_count_with_fallback FUNCTION
CREATE OR REPLACE FUNCTION get_video_count_with_fallback(
    p_channel_id TEXT,
    p_user_id UUID,
    p_days_back INTEGER DEFAULT 7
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
        AND ap.created_at >= NOW() - INTERVAL '1 day' * p_days_back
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
GRANT EXECUTE ON FUNCTION parse_duration_to_seconds(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION parse_duration_to_seconds(TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION get_video_count_with_fallback(TEXT, UUID, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION get_video_count_with_fallback(TEXT, UUID, INTEGER) TO service_role;
