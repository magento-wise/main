-- Test JWT Authentication Fixes
-- Run this in your Supabase SQL Editor to verify the fixes

-- 1. Test the auto-fix-stuck-articles endpoint with CRON_SIGNATURE
SELECT 'Testing auto-fix-stuck-articles with CRON_SIGNATURE...' as test_step;

SELECT net.http_post(
  url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/auto-fix-stuck-articles?sig=' ||
         (select value from app_settings where key='CRON_SIGNATURE'),
  headers := '{"Content-Type":"application/json"}'::jsonb,
  body := jsonb_build_object('trigger','cron','timestamp', to_char(now(), 'YYYY-MM-DD HH24:MI:SS'))
) as request_id;

-- 2. Test refresh-stuck-articles endpoint
SELECT 'Testing refresh-stuck-articles with CRON_SIGNATURE...' as test_step;

SELECT net.http_post(
  url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/refresh-stuck-articles?sig=' ||
         (select value from app_settings where key='CRON_SIGNATURE'),
  headers := '{"Content-Type":"application/json"}'::jsonb,
  body := jsonb_build_object('trigger','cron_backup','timestamp', to_char(now(), 'YYYY-MM-DD HH24:MI:SS'))
) as request_id;

-- 3. Test process-queued-articles endpoint
SELECT 'Testing process-queued-articles with CRON_SIGNATURE...' as test_step;

SELECT net.http_post(
  url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/process-queued-articles?sig=' ||
         (select value from app_settings where key='CRON_SIGNATURE'),
  headers := '{"Content-Type":"application/json"}'::jsonb,
  body := jsonb_build_object('trigger','cron','timestamp', to_char(now(), 'YYYY-MM-DD HH24:MI:SS'))
) as request_id;

-- 4. Test edge-function-health-check endpoint
SELECT 'Testing edge-function-health-check with CRON_SIGNATURE...' as test_step;

SELECT net.http_post(
  url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/edge-function-health-check?sig=' ||
         (select value from app_settings where key='CRON_SIGNATURE'),
  headers := '{"Content-Type":"application/json"}'::jsonb,
  body := jsonb_build_object('trigger','cron','timestamp', to_char(now(), 'YYYY-MM-DD HH24:MI:SS'))
) as request_id;

-- 5. Check the results of these tests
SELECT 'Checking test results...' as test_step;

SELECT 
    id,
    status_code,
    content_type,
    timed_out,
    error_msg,
    created,
    LEFT(content, 100) as content_preview
FROM net._http_response 
WHERE created > NOW() - INTERVAL '5 minutes'
ORDER BY created DESC 
LIMIT 10;

-- 6. Verify CRON_SIGNATURE exists
SELECT 'Verifying CRON_SIGNATURE exists...' as test_step;

SELECT 
    key,
    CASE 
        WHEN value IS NOT NULL THEN 'EXISTS'
        ELSE 'MISSING'
    END as status,
    CASE 
        WHEN value IS NOT NULL THEN LENGTH(value) || ' characters'
        ELSE 'N/A'
    END as length
FROM app_settings 
WHERE key = 'CRON_SIGNATURE';

-- 7. Show current cron job status
SELECT 'Current cron job status...' as test_step;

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
ORDER BY jobid;
