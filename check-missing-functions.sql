-- Check for missing database functions
SELECT 
    'MISSING FUNCTIONS CHECK' as check_type,
    'Checking for commonly needed functions...' as status;

-- Check if get_video_count_with_fallback exists
SELECT 
    'VIDEO COUNT FUNCTION' as check_type,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.routines 
            WHERE routine_name = 'get_video_count_with_fallback'
            AND routine_schema = 'public'
        ) THEN '✅ get_video_count_with_fallback exists'
        ELSE '❌ get_video_count_with_fallback missing'
    END as status;

-- Check if get_active_cron_jobs exists
SELECT 
    'CRON FUNCTION' as check_type,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.routines 
            WHERE routine_name = 'get_active_cron_jobs'
            AND routine_schema = 'public'
        ) THEN '✅ get_active_cron_jobs exists'
        ELSE '❌ get_active_cron_jobs missing'
    END as status;

-- Check if parse_duration_to_seconds exists
SELECT 
    'DURATION FUNCTION' as check_type,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.routines 
            WHERE routine_name = 'parse_duration_to_seconds'
            AND routine_schema = 'public'
        ) THEN '✅ parse_duration_to_seconds exists'
        ELSE '❌ parse_duration_to_seconds missing'
    END as status;
