-- Fix YouTube Monitoring Cron Job URL
-- This script updates the cron job to use the correct Supabase URL

-- =============================================================================
-- STEP 1: DROP THE OLD CRON JOB
-- =============================================================================

SELECT cron.unschedule('youtube-monitoring-schedule');

-- =============================================================================
-- STEP 2: CREATE NEW CRON JOB WITH CORRECT URL
-- =============================================================================

SELECT cron.schedule(
  'youtube-monitoring-schedule',
  '0 */6 * * *', -- Run every 6 hours at minute 0
  $$
  SELECT
    net.http_post(
        url:='https://vlqrmcmgcspcpwubvhwi.supabase.co/functions/v1/schedule-youtube-monitor',
        headers:='{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZscXJtY21nY3NwY3B3dWJ2aHdpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k"}'::jsonb,
        body:='{"scheduled": true, "trigger": "cron"}'::jsonb
    ) as request_id;
  $$
);

-- =============================================================================
-- STEP 3: VERIFY THE FIX
-- =============================================================================

SELECT
  'CRON_JOB_FIXED' as check_name,
  jobname,
  active,
  schedule,
  CASE 
    WHEN command LIKE '%vlqrmcmgcspcpwubvhwi%' THEN 'Correct URL'
    ELSE 'Wrong URL'
  END as url_status
FROM cron.job 
WHERE jobname = 'youtube-monitoring-schedule';

-- =============================================================================
-- STEP 4: MANUAL TRIGGER TEST
-- =============================================================================

SELECT
  'MANUAL_TRIGGER_TEST' as test_name,
  net.http_post(
      url:='https://vlqrmcmgcspcpwubvhwi.supabase.co/functions/v1/schedule-youtube-monitor',
      headers:='{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZscXJtY21nY3NwY3B3dWJ2aHdpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k"}'::jsonb,
      body:='{"scheduled": true, "trigger": "manual_test"}'::jsonb
  ) as request_id;
