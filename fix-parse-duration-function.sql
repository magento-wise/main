-- Fix missing parse_duration_to_seconds function
-- This function is needed for YouTube video processing

-- Create the parse_duration_to_seconds function
CREATE OR REPLACE FUNCTION parse_duration_to_seconds(duration_text TEXT)
RETURNS INTEGER AS $$
DECLARE
    hours INTEGER := 0;
    minutes INTEGER := 0;
    seconds INTEGER := 0;
    parts TEXT[];
    part TEXT;
    value INTEGER;
    unit TEXT;
BEGIN
    -- Handle null or empty input
    IF duration_text IS NULL OR duration_text = '' THEN
        RETURN 0;
    END IF;
    
    -- Remove 'PT' prefix if present (ISO 8601 duration format)
    duration_text := REPLACE(duration_text, 'PT', '');
    
    -- Split by time units
    parts := string_to_array(duration_text, 'T');
    
    -- Process each part
    FOREACH part IN ARRAY parts
    LOOP
        -- Extract hours (H)
        IF part LIKE '%H' THEN
            value := CAST(REPLACE(part, 'H', '') AS INTEGER);
            hours := value;
        -- Extract minutes (M)
        ELSIF part LIKE '%M' THEN
            value := CAST(REPLACE(part, 'M', '') AS INTEGER);
            minutes := value;
        -- Extract seconds (S)
        ELSIF part LIKE '%S' THEN
            value := CAST(REPLACE(part, 'S', '') AS INTEGER);
            seconds := value;
        END IF;
    END LOOP;
    
    -- Convert to total seconds
    RETURN (hours * 3600) + (minutes * 60) + seconds;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Test the function
SELECT parse_duration_to_seconds('PT1H2M30S') as test_result;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION parse_duration_to_seconds(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION parse_duration_to_seconds(TEXT) TO service_role;
