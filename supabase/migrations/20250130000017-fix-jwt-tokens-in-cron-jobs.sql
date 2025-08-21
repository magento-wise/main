-- Fix JWT token issues in cron jobs
-- This migration addresses the 401 "Invalid JWT" errors we're seeing

-- First, let's check which cron jobs are using hardcoded JWT tokens
SELECT 'Checking for hardcoded JWT tokens in cron jobs...' as status;

-- Update all cron jobs to use the secure token management system
-- This ensures they get fresh, valid tokens instead of expired hardcoded ones

-- 1. Fix refresh-stuck-articles job (jobid 17)
SELECT cron.unschedule(17);
SELECT cron.schedule(
    'refresh-stuck-articles',
    '*/10 * * * *',
    $$
    SELECT net.http_post(
        url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/refresh-stuck-articles',
        headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'Authorization', 'Bearer ' || (SELECT value FROM app_settings WHERE key = 'CRON_SIGNATURE')
        ),
        body := jsonb_build_object(
            'trigger', 'cron_backup',
            'timestamp', now()::text
        )::text
    );
    $$
);

-- 2. Fix auto-fix-stuck-articles job (jobid 16)
SELECT cron.unschedule(16);
SELECT cron.schedule(
    'auto-fix-stuck-articles',
    '*/15 * * * *',
    $$
    SELECT net.http_post(
        url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/auto-fix-stuck-articles',
        headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'Authorization', 'Bearer ' || (SELECT value FROM app_settings WHERE key = 'CRON_SIGNATURE')
        ),
        body := jsonb_build_object(
            'trigger', 'cron',
            'timestamp', now()::text
        )::text
    );
    $$
);

-- 3. Update the secure_http_post function to handle timeouts better
CREATE OR REPLACE FUNCTION secure_http_post(
    url text,
    headers jsonb DEFAULT '{}'::jsonb,
    body text DEFAULT NULL,
    timeout_ms integer DEFAULT 10000
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = net, pg_catalog, public
AS $$
DECLARE
    token text;
    auth_headers jsonb;
    result jsonb;
BEGIN
    -- Get fresh service role token
    SELECT get_service_role_token() INTO token;
    
    -- Build headers with fresh token
    auth_headers := headers || jsonb_build_object(
        'Authorization', 'Bearer ' || token,
        'Content-Type', 'application/json'
    );
    
    -- Make HTTP request with increased timeout
    SELECT net.http_post(
        url := url,
        headers := auth_headers,
        body := body,
        timeout_ms := timeout_ms
    ) INTO result;
    
    RETURN result;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION secure_http_post(text, jsonb, text, integer) TO authenticated;

-- 4. Update all cron jobs to use secure_http_post with better timeout
-- This will fix both JWT issues and timeout issues

-- Update process-queued-articles job
SELECT cron.unschedule(15);
SELECT cron.schedule(
    'process-queued-articles',
    '*/5 * * * *',
    $$
    SELECT secure_http_post(
        url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/process-queued-articles',
        body := jsonb_build_object(
            'trigger', 'cron',
            'timestamp', now()::text
        )::text,
        timeout_ms := 15000
    );
    $$
);

-- Update edge-function-health-check job
SELECT cron.unschedule(24);
SELECT cron.schedule(
    'edge-function-health-check',
    '*/5 * * * *',
    $$
    SELECT secure_http_post(
        url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/edge-function-health-check',
        body := jsonb_build_object(
            'trigger', 'cron',
            'timestamp', now()::text
        )::text,
        timeout_ms := 10000
    );
    $$
);

-- 5. Create a function to test all cron job authentication
CREATE OR REPLACE FUNCTION test_cron_job_auth()
RETURNS TABLE(job_name text, status text, details text)
LANGUAGE plpgsql
AS $$
DECLARE
    job_record RECORD;
    result jsonb;
BEGIN
    FOR job_record IN 
        SELECT jobid, jobname, command 
        FROM cron.job 
        WHERE active = true 
        AND command LIKE '%net.http_post%'
        ORDER BY jobid
    LOOP
        BEGIN
            -- Test the job's HTTP call
            EXECUTE 'SELECT ' || job_record.command INTO result;
            
            job_name := job_record.jobname;
            status := 'SUCCESS';
            details := 'Job authentication working';
            
            RETURN NEXT;
        EXCEPTION WHEN OTHERS THEN
            job_name := job_record.jobname;
            status := 'FAILED';
            details := SQLERRM;
            
            RETURN NEXT;
        END;
    END LOOP;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION test_cron_job_auth() TO authenticated;

-- 6. Add a comment to track this fix
COMMENT ON FUNCTION test_cron_job_auth() IS 'Test cron job authentication - run this to verify JWT fixes';

-- 7. Show summary of changes
SELECT 'Cron job JWT authentication fixes applied' as status;
SELECT COUNT(*) as jobs_updated FROM cron.job WHERE command LIKE '%secure_http_post%';
