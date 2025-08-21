-- Comprehensive Cron Jobs Check
-- This script will show all cron jobs currently in the database

-- =============================================================================
-- STEP 1: CHECK ALL CRON JOBS IN THE SYSTEM
-- =============================================================================

SELECT 
    'ALL CRON JOBS' as check_type,
    jobid,
    jobname,
    schedule,
    active,
    CASE 
        WHEN command LIKE '%youtube%' THEN 'YouTube Related'
        WHEN command LIKE '%monitor%' THEN 'Monitoring'
        WHEN command LIKE '%cleanup%' THEN 'Cleanup'
        WHEN command LIKE '%sync%' THEN 'Sync'
        WHEN command LIKE '%process%' THEN 'Processing'
        ELSE 'Other'
    END as job_category,
    LENGTH(command) as command_length,
    SUBSTRING(command, 1, 100) || CASE WHEN LENGTH(command) > 100 THEN '...' ELSE '' END as command_preview
FROM cron.job 
ORDER BY jobname;

-- =============================================================================
-- STEP 2: CHECK YOUTUBE-RELATED CRON JOBS
-- =============================================================================

SELECT 
    'YOUTUBE CRON JOBS' as check_type,
    jobid,
    jobname,
    schedule,
    active,
    CASE 
        WHEN jobname LIKE '%youtube%' THEN 'YouTube'
        WHEN jobname LIKE '%monitor%' THEN 'Monitor'
        WHEN jobname LIKE '%quota%' THEN 'Quota'
        WHEN jobname LIKE '%scan%' THEN 'Scanner'
        ELSE 'Other'
    END as youtube_job_type
FROM cron.job 
WHERE jobname LIKE '%youtube%' 
   OR jobname LIKE '%monitor%'
   OR jobname LIKE '%quota%'
   OR jobname LIKE '%scan%'
   OR command LIKE '%youtube%'
ORDER BY jobname;

-- =============================================================================
-- STEP 3: CHECK ACTIVE VS INACTIVE JOBS
-- =============================================================================

SELECT 
    'JOB STATUS SUMMARY' as check_type,
    COUNT(*) as total_jobs,
    COUNT(CASE WHEN active = true THEN 1 END) as active_jobs,
    COUNT(CASE WHEN active = false THEN 1 END) as inactive_jobs,
    ROUND(COUNT(CASE WHEN active = true THEN 1 END)::float / COUNT(*) * 100, 2) as active_percentage
FROM cron.job;

-- =============================================================================
-- STEP 4: CHECK JOB SCHEDULES
-- =============================================================================

SELECT 
    'JOB SCHEDULES' as check_type,
    schedule,
    COUNT(*) as job_count,
    STRING_AGG(jobname, ', ') as job_names
FROM cron.job 
GROUP BY schedule 
ORDER BY job_count DESC;

-- =============================================================================
-- STEP 5: CHECK FOR STUCK OR PROBLEMATIC JOBS
-- =============================================================================

SELECT 
    'POTENTIAL ISSUES' as check_type,
    jobid,
    jobname,
    schedule,
    active,
    CASE 
        WHEN command LIKE '%vlqrmcmgcspcpwubvhwi%' THEN 'Old URL (vlqrmcmgcspcpwubvhwi)'
        WHEN command LIKE '%kwouztrxlpqynyzsxutq%' THEN 'Current URL (kwouztrxlpqynyzsxutq)'
        WHEN command LIKE '%http%' AND command NOT LIKE '%kwouztrxlpqynyzsxutq%' THEN 'Different URL'
        ELSE 'No URL'
    END as url_status,
    CASE 
        WHEN schedule = '*/30 * * * *' THEN 'Every 30 minutes'
        WHEN schedule = '*/15 * * * *' THEN 'Every 15 minutes'
        WHEN schedule = '*/5 * * * *' THEN 'Every 5 minutes'
        WHEN schedule = '0 * * * *' THEN 'Every hour'
        WHEN schedule = '0 */2 * * *' THEN 'Every 2 hours'
        WHEN schedule = '0 */6 * * *' THEN 'Every 6 hours'
        WHEN schedule = '0 0 * * *' THEN 'Daily'
        ELSE 'Custom schedule'
    END as schedule_description
FROM cron.job 
WHERE active = true
ORDER BY jobname;

-- =============================================================================
-- STEP 6: CHECK FUNCTION AVAILABILITY
-- =============================================================================

SELECT 
    'FUNCTION CHECK' as check_type,
    'get_active_cron_jobs' as function_name,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.routines 
            WHERE routine_name = 'get_active_cron_jobs' 
            AND routine_schema = 'public'
        ) THEN 'EXISTS'
        ELSE 'MISSING'
    END as status;

-- =============================================================================
-- STEP 7: TEST THE FUNCTION
-- =============================================================================

SELECT 
    'FUNCTION TEST' as check_type,
    COUNT(*) as jobs_returned,
    COUNT(CASE WHEN active = true THEN 1 END) as active_jobs_returned
FROM get_active_cron_jobs();

-- =============================================================================
-- STEP 8: SUMMARY FOR CRON PAGE
-- =============================================================================

SELECT 
    'CRON PAGE SUMMARY' as check_type,
    (SELECT COUNT(*) FROM cron.job) as total_jobs_in_system,
    (SELECT COUNT(*) FROM get_active_cron_jobs()) as jobs_returned_by_function,
    (SELECT COUNT(*) FROM cron.job WHERE active = true) as active_jobs_in_system,
    (SELECT COUNT(*) FROM get_active_cron_jobs() WHERE active = true) as active_jobs_returned_by_function,
    CASE 
        WHEN (SELECT COUNT(*) FROM cron.job) = (SELECT COUNT(*) FROM get_active_cron_jobs()) 
        THEN 'MATCH'
        ELSE 'MISMATCH'
    END as data_consistency;
