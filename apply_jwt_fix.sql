-- Apply JWT Authentication Fixes Immediately
-- Run this in your Supabase SQL Editor to fix the 401 errors

-- Step 1: Ensure CRON_SIGNATURE exists
INSERT INTO app_settings(key, value) 
VALUES ('CRON_SIGNATURE', 'REPLACE_WITH_NEW_RANDOM_SECRET_32_CHARS_LONG')
ON CONFLICT (key) DO NOTHING;

-- Step 2: Update the secure_http_post function with better timeout handling
CREATE OR REPLACE FUNCTION secure_http_post(
    url text,
    headers jsonb DEFAULT '{}'::jsonb,
    body text DEFAULT NULL,
    timeout_ms integer DEFAULT 15000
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

-- Step 3: Check which jobs exist before fixing them
SELECT 'Checking existing cron jobs...' as status;

SELECT 
    jobid,
    jobname,
    active,
    CASE 
        WHEN command LIKE '%auto-fix-stuck-articles%' THEN 'AUTO_FIX_STUCK_ARTICLES'
        WHEN command LIKE '%refresh-stuck-articles%' THEN 'REFRESH_STUCK_ARTICLES'
        WHEN command LIKE '%process-queued-articles%' THEN 'PROCESS_QUEUED_ARTICLES'
        WHEN command LIKE '%edge-function-health-check%' THEN 'EDGE_FUNCTION_HEALTH_CHECK'
        ELSE 'OTHER'
    END as job_type
FROM cron.job 
WHERE active = true 
AND (
    command LIKE '%auto-fix-stuck-articles%' OR
    command LIKE '%refresh-stuck-articles%' OR
    command LIKE '%process-queued-articles%' OR
    command LIKE '%edge-function-health-check%'
)
ORDER BY jobid;

-- Step 4: Fix the failing cron jobs safely
-- Fix auto-fix-stuck-articles (only if it exists)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'auto-fix-stuck-articles' AND active = true) THEN
        PERFORM cron.unschedule(jobid) FROM cron.job WHERE jobname = 'auto-fix-stuck-articles';
        PERFORM cron.schedule(
            'auto-fix-stuck-articles',
            '*/15 * * * *',
            $$
            SELECT net.http_post(
                url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/auto-fix-stuck-articles?sig=' ||
                       (SELECT value FROM app_settings WHERE key = 'CRON_SIGNATURE'),
                headers := '{"Content-Type":"application/json"}'::jsonb,
                body := jsonb_build_object(
                    'trigger', 'cron',
                    'timestamp', now()::text
                )::text,
                timeout_ms := 15000
            );
            $$
        );
        RAISE NOTICE 'Fixed auto-fix-stuck-articles job';
    ELSE
        RAISE NOTICE 'auto-fix-stuck-articles job not found, creating new one';
        PERFORM cron.schedule(
            'auto-fix-stuck-articles',
            '*/15 * * * *',
            $$
            SELECT net.http_post(
                url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/auto-fix-stuck-articles?sig=' ||
                       (SELECT value FROM app_settings WHERE key = 'CRON_SIGNATURE'),
                headers := '{"Content-Type":"application/json"}'::jsonb,
                body := jsonb_build_object(
                    'trigger', 'cron',
                    'timestamp', now()::text
                )::text,
                timeout_ms := 15000
            );
            $$
        );
    END IF;
END $$;

-- Fix refresh-stuck-articles (only if it exists)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'refresh-stuck-articles' AND active = true) THEN
        PERFORM cron.unschedule(jobid) FROM cron.job WHERE jobname = 'refresh-stuck-articles';
        PERFORM cron.schedule(
            'refresh-stuck-articles',
            '*/10 * * * *',
            $$
            SELECT net.http_post(
                url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/refresh-stuck-articles?sig=' ||
                       (SELECT value FROM app_settings WHERE key = 'CRON_SIGNATURE'),
                headers := '{"Content-Type":"application/json"}'::jsonb,
                body := jsonb_build_object(
                    'trigger', 'cron_backup',
                    'timestamp', now()::text
                )::text,
                timeout_ms := 15000
            );
            $$
        );
        RAISE NOTICE 'Fixed refresh-stuck-articles job';
    ELSE
        RAISE NOTICE 'refresh-stuck-articles job not found, creating new one';
        PERFORM cron.schedule(
            'refresh-stuck-articles',
            '*/10 * * * *',
            $$
            SELECT net.http_post(
                url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/refresh-stuck-articles?sig=' ||
                       (SELECT value FROM app_settings WHERE key = 'CRON_SIGNATURE'),
                headers := '{"Content-Type":"application/json"}'::jsonb,
                body := jsonb_build_object(
                    'trigger', 'cron_backup',
                    'timestamp', now()::text
                )::text,
                timeout_ms := 15000
            );
            $$
        );
    END IF;
END $$;

-- Fix process-queued-articles (only if it exists)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'process-queued-articles' AND active = true) THEN
        PERFORM cron.unschedule(jobid) FROM cron.job WHERE jobname = 'process-queued-articles';
        PERFORM cron.schedule(
            'process-queued-articles',
            '*/5 * * * *',
            $$
            SELECT net.http_post(
                url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/process-queued-articles?sig=' ||
                       (SELECT value FROM app_settings WHERE key = 'CRON_SIGNATURE'),
                headers := '{"Content-Type":"application/json"}'::jsonb,
                body := jsonb_build_object(
                    'trigger', 'cron',
                    'timestamp', now()::text
                )::text,
                timeout_ms := 15000
            );
            $$
        );
        RAISE NOTICE 'Fixed process-queued-articles job';
    ELSE
        RAISE NOTICE 'process-queued-articles job not found, creating new one';
        PERFORM cron.schedule(
            'process-queued-articles',
            '*/5 * * * *',
            $$
            SELECT net.http_post(
                url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/process-queued-articles?sig=' ||
                       (SELECT value FROM app_settings WHERE key = 'CRON_SIGNATURE'),
                headers := '{"Content-Type":"application/json"}'::jsonb,
                body := jsonb_build_object(
                    'trigger', 'cron',
                    'timestamp', now()::text
                )::text,
                timeout_ms := 15000
            );
            $$
        );
    END IF;
END $$;

-- Fix edge-function-health-check (only if it exists)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'edge-function-health-check' AND active = true) THEN
        PERFORM cron.unschedule(jobid) FROM cron.job WHERE jobname = 'edge-function-health-check';
        PERFORM cron.schedule(
            'edge-function-health-check',
            '*/5 * * * *',
            $$
            SELECT net.http_post(
                url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/edge-function-health-check?sig=' ||
                       (SELECT value FROM app_settings WHERE key = 'CRON_SIGNATURE'),
                headers := '{"Content-Type":"application/json"}'::jsonb,
                body := jsonb_build_object(
                    'trigger', 'cron',
                    'timestamp', now()::text
                )::text,
                timeout_ms := 10000
            );
            $$
        );
        RAISE NOTICE 'Fixed edge-function-health-check job';
    ELSE
        RAISE NOTICE 'edge-function-health-check job not found, creating new one';
        PERFORM cron.schedule(
            'edge-function-health-check',
            '*/5 * * * *',
            $$
            SELECT net.http_post(
                url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/edge-function-health-check?sig=' ||
                       (SELECT value FROM app_settings WHERE key = 'CRON_SIGNATURE'),
                headers := '{"Content-Type":"application/json"}'::jsonb,
                body := jsonb_build_object(
                    'trigger', 'cron',
                    'timestamp', now()::text
                )::text,
                timeout_ms := 10000
            );
            $$
        );
    END IF;
END $$;

-- Step 5: Test one of the fixed jobs
SELECT 'Testing fixed auto-fix-stuck-articles job...' as status;

SELECT net.http_post(
  url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/auto-fix-stuck-articles?sig=' ||
         (select value from app_settings where key='CRON_SIGNATURE'),
  headers := '{"Content-Type":"application/json"}'::jsonb,
  body := jsonb_build_object('trigger','cron','timestamp', to_char(now(), 'YYYY-MM-DD HH24:MI:SS')),
  timeout_ms := 15000
) as request_id;

-- Step 6: Show summary
SELECT 'JWT Authentication Fixes Applied Successfully!' as status;
SELECT COUNT(*) as fixed_jobs FROM cron.job WHERE command LIKE '%CRON_SIGNATURE%';

-- Step 7: Show updated job status
SELECT 'Updated cron job status...' as status;

SELECT 
    jobid,
    jobname,
    active,
    CASE 
        WHEN command LIKE '%CRON_SIGNATURE%' THEN 'USING_SIGNATURE'
        WHEN command LIKE '%secure_http_post%' THEN 'USING_SECURE_HTTP'
        WHEN command LIKE '%net.http_post%' THEN 'USING_DIRECT_HTTP'
        ELSE 'UNKNOWN'
    END as auth_method
FROM cron.job 
WHERE active = true 
AND (
    command LIKE '%auto-fix-stuck-articles%' OR
    command LIKE '%refresh-stuck-articles%' OR
    command LIKE '%process-queued-articles%' OR
    command LIKE '%edge-function-health-check%'
)
ORDER BY jobid;
