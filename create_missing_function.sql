-- Fix missing parse_duration_to_seconds function
-- This function is required by get_video_count_with_fallback and other video counting functions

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
    v_matches := regexp_matches(duration_text, 'PT(?:(\\d+)H)?(?:(\\d+)M)?(?:(\\d+)S)?');
    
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
      -- If parsing fails, return 0
      v_seconds := 0;
    END;
  END IF;
  
  RETURN v_seconds;
END;
$$;

-- Test the function
SELECT parse_duration_to_seconds('PT1H2M30S') as test_result;
