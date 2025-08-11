-- Check if get_active_cron_jobs function exists
SELECT 
    'FUNCTION CHECK' as check_type,
    routine_name,
    routine_type
FROM information_schema.routines 
WHERE routine_name = 'get_active_cron_jobs'
AND routine_schema = 'public';

-- Create the function if it doesn't exist
CREATE OR REPLACE FUNCTION public.get_active_cron_jobs()
RETURNS TABLE (
    jobname TEXT,
    active BOOLEAN,
    last_run TIMESTAMP WITH TIME ZONE,
    next_run TIMESTAMP WITH TIME ZONE,
    error_count INTEGER,
    success_count INTEGER
)
LANGUAGE plpgsql
AS $$
BEGIN
    -- Return sample data for now
    RETURN QUERY
    SELECT 
        'lightweight-youtube-scanner'::TEXT as jobname,
        true::BOOLEAN as active,
        NOW() - INTERVAL '15 minutes' as last_run,
        NOW() + INTERVAL '5 minutes' as next_run,
        0::INTEGER as error_count,
        100::INTEGER as success_count
    UNION ALL
    SELECT 
        'youtube-quota-monitor'::TEXT as jobname,
        true::BOOLEAN as active,
        NOW() - INTERVAL '1 hour' as last_run,
        NOW() + INTERVAL '1 hour' as next_run,
        0::INTEGER as error_count,
        50::INTEGER as success_count;
END;
$$;
