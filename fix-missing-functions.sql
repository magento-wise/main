-- Fix missing functions
-- This will create the essential functions that are missing

-- Create parse_duration_to_seconds function
CREATE OR REPLACE FUNCTION parse_duration_to_seconds(duration_text TEXT)
RETURNS INTEGER AS $$
DECLARE
    hours INTEGER := 0;
    minutes INTEGER := 0;
    seconds INTEGER := 0;
    parts TEXT[];
    part TEXT;
    value INTEGER;
BEGIN
    IF duration_text IS NULL OR duration_text = '' THEN
        RETURN 0;
    END IF;

    duration_text := REPLACE(duration_text, 'PT', '');
    parts := string_to_array(duration_text, 'T');

    FOREACH part IN ARRAY parts
    LOOP
        IF part LIKE '%H' THEN
            value := CAST(REPLACE(part, 'H', '') AS INTEGER);
            hours := value;
        ELSIF part LIKE '%M' THEN
            value := CAST(REPLACE(part, 'M', '') AS INTEGER);
            minutes := value;
        ELSIF part LIKE '%S' THEN
            value := CAST(REPLACE(part, 'S', '') AS INTEGER);
            seconds := value;
        END IF;
    END LOOP;

    RETURN (hours * 3600) + (minutes * 60) + seconds;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

SELECT 'parse_duration_to_seconds function created successfully' as status;

-- Create get_active_cron_jobs function
CREATE OR REPLACE FUNCTION get_active_cron_jobs()
RETURNS TABLE (
    job_id BIGINT,
    job_name TEXT,
    schedule TEXT,
    command TEXT,
    active BOOLEAN,
    last_run TIMESTAMPTZ,
    next_run TIMESTAMPTZ
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        j.jobid,
        j.jobname::TEXT,
        j.schedule::TEXT,
        j.command::TEXT,
        j.active,
        j.last_run,
        j.next_run
    FROM cron.job j
    WHERE j.active = true
    ORDER BY j.jobname;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

SELECT 'get_active_cron_jobs function created successfully' as status;

-- Grant permissions
GRANT EXECUTE ON FUNCTION parse_duration_to_seconds(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION parse_duration_to_seconds(TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION get_active_cron_jobs() TO authenticated;
GRANT EXECUTE ON FUNCTION get_active_cron_jobs() TO service_role;

SELECT 'Function permissions granted' as status;

-- Test the function
SELECT 
    'Function test' as check_type,
    parse_duration_to_seconds('PT1H30M15S') as test_duration_seconds;

-- Show all functions
SELECT 
    'Functions created' as check_type,
    routine_name,
    routine_type
FROM information_schema.routines 
WHERE routine_schema = 'public' 
AND routine_name IN ('parse_duration_to_seconds', 'get_active_cron_jobs');
