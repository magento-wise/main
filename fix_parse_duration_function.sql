-- Fix Missing parse_duration_to_seconds Function
-- Execute this in Supabase SQL Editor to fix video counting errors

-- =============================================================================
-- STEP 1: CREATE THE MISSING FUNCTION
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
-- STEP 2: GRANT PERMISSIONS
-- =============================================================================

GRANT EXECUTE ON FUNCTION parse_duration_to_seconds(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION parse_duration_to_seconds(TEXT) TO service_role;

-- =============================================================================
-- STEP 3: TEST THE FUNCTION
-- =============================================================================

-- Test with various duration formats
SELECT 
  'PT1H2M3S' as test_duration,
  parse_duration_to_seconds('PT1H2M3S') as seconds;

SELECT 
  'PT30S' as test_duration,
  parse_duration_to_seconds('PT30S') as seconds;

SELECT 
  '3600' as test_duration,
  parse_duration_to_seconds('3600') as seconds;

-- =============================================================================
-- STEP 4: SUCCESS MESSAGE
-- =============================================================================

SELECT '✅ parse_duration_to_seconds function created successfully!' as status;
