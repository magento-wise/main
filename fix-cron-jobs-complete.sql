-- 🔧 COMPLETE CRON JOBS FIX - Fix all cron jobs to work smoothly
-- This script will fix the cron jobs that are showing "Never" for Last Run

-- 1. First, let's check what cron jobs exist and their current status
SELECT 
  jobid,
  schedule,
  command,
  active,
  nodename,
  nodeport,
  database,
  username
FROM cron.job 
WHERE active = true 
ORDER BY jobid;

-- 2. Check recent cron job runs to see what's happening
SELECT 
  jobid,
  command,
  start_time,
  end_time,
  return_message,
  total_runtime
FROM cron.job_run_details 
WHERE start_time > NOW() - INTERVAL '24 hours'
ORDER BY start_time DESC 
LIMIT 10;

-- 3. Fix the YouTube monitoring cron job (most important for new suggestions)
-- Drop and recreate with proper JWT authentication
SELECT cron.unschedule('youtube-monitor-daily');
SELECT cron.unschedule('youtube-monitor-hourly');

-- Create the daily YouTube monitoring job
SELECT cron.schedule(
  'youtube-monitor-daily',
  '0 6 * * *', -- Run at 6 AM daily
  'SELECT net.http_post(
    url := ''https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/schedule-youtube-monitor'',
    headers := jsonb_build_object(
      ''Content-Type'', ''application/json'',
      ''Authorization'', ''Bearer '' || current_setting(''request.header.apikey'', true)
    ),
    body := jsonb_build_object(''trigger'', ''daily-cron'')
  );'
);

-- Create the hourly YouTube monitoring job for more frequent updates
SELECT cron.schedule(
  'youtube-monitor-hourly',
  '0 * * * *', -- Run every hour
  'SELECT net.http_post(
    url := ''https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/schedule-youtube-monitor'',
    headers := jsonb_build_object(
      ''Content-Type'', ''application/json'',
      ''Authorization'', ''Bearer '' || current_setting(''request.header.apikey'', true)
    ),
    body := jsonb_build_object(''trigger'', ''hourly-cron'')
  );'
);

-- 4. Fix the YouTube quota monitoring job
SELECT cron.unschedule('youtube-quota-monitor');

SELECT cron.schedule(
  'youtube-quota-monitor',
  '*/30 * * * *', -- Run every 30 minutes
  'SELECT net.http_post(
    url := ''https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/youtube-quota-monitor'',
    headers := jsonb_build_object(
      ''Content-Type'', ''application/json'',
      ''Authorization'', ''Bearer '' || current_setting(''request.header.apikey'', true)
    ),
    body := jsonb_build_object(''trigger'', ''cron-monitor'')
  );'
);

-- 5. Fix the article processing queue job
SELECT cron.unschedule('process-queued-articles');

SELECT cron.schedule(
  'process-queued-articles',
  '*/5 * * * *', -- Run every 5 minutes
  'SELECT net.http_post(
    url := ''https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/process-queued-articles'',
    headers := jsonb_build_object(
      ''Content-Type'', ''application/json'',
      ''Authorization'', ''Bearer '' || current_setting(''request.header.apikey'', true)
    ),
    body := jsonb_build_object(''trigger'', ''cron-processor'')
  );'
);

-- 6. Fix the stuck articles refresh job
SELECT cron.unschedule('refresh-stuck-articles');

SELECT cron.schedule(
  'refresh-stuck-articles',
  '*/15 * * * *', -- Run every 15 minutes
  'SELECT net.http_post(
    url := ''https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/refresh-stuck-articles'',
    headers := jsonb_build_object(
      ''Content-Type'', ''application/json'',
      ''Authorization'', ''Bearer '' || current_setting(''request.header.apikey'', true)
    ),
    body := jsonb_build_object(''trigger'', ''cron-refresh'')
  );'
);

-- 7. Fix the YouTube API key retest job
SELECT cron.unschedule('youtube-api-key-retest');

SELECT cron.schedule(
  'youtube-api-key-retest',
  '0 2 * * *', -- Run at 2 AM daily
  'SELECT net.http_post(
    url := ''https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/youtube-api-key-retest'',
    headers := jsonb_build_object(
      ''Content-Type'', ''application/json'',
      ''Authorization'', ''Bearer '' || current_setting(''request.header.apikey'', true)
    ),
    body := jsonb_build_object(''trigger'', ''daily-retest'')
  );'
);

-- 8. Fix the pipeline tests job
SELECT cron.unschedule('schedule-pipeline-tests');

SELECT cron.schedule(
  'schedule-pipeline-tests',
  '0 4 * * *', -- Run at 4 AM daily
  'SELECT net.http_post(
    url := ''https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/schedule-pipeline-tests'',
    headers := jsonb_build_object(
      ''Content-Type'', ''application/json'',
      ''Authorization'', ''Bearer '' || current_setting(''request.header.apikey'', true)
    ),
    body := jsonb_build_object(''trigger'', ''daily-tests'')
  );'
);

-- 9. Fix the queue priority worker job
SELECT cron.unschedule('queue-priority-worker');

SELECT cron.schedule(
  'queue-priority-worker',
  '*/10 * * * *', -- Run every 10 minutes
  'SELECT net.http_post(
    url := ''https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/queue-priority-worker'',
    headers := jsonb_build_object(
      ''Content-Type'', ''application/json'',
      ''Authorization'', ''Bearer '' || current_setting(''request.header.apikey'', true)
    ),
    body := jsonb_build_object(''trigger'', ''priority-worker'')
  );'
);

-- 10. Fix the reset YouTube quotas job
SELECT cron.unschedule('reset-youtube-quotas');

SELECT cron.schedule(
  'reset-youtube-quotas',
  '0 0 1 * *', -- Run at midnight on the 1st of each month
  'SELECT net.http_post(
    url := ''https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/reset-youtube-quotas'',
    headers := jsonb_build_object(
      ''Content-Type'', ''application/json'',
      ''Authorization'', ''Bearer '' || current_setting(''request.header.apikey'', true)
    ),
    body := jsonb_build_object(''trigger'', ''monthly-reset'')
  );'
);

-- 11. Verify all jobs are now active
SELECT 
  jobid,
  schedule,
  command,
  active,
  nodename,
  nodeport,
  database,
  username
FROM cron.job 
WHERE active = true 
ORDER BY jobid;

-- 12. Test one job manually to make sure it works
SELECT net.http_post(
  url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/schedule-youtube-monitor',
  headers := jsonb_build_object(
    'Content-Type', 'application/json',
    'Authorization', 'Bearer ' || current_setting('request.header.apikey', true)
  ),
  body := jsonb_build_object('trigger', 'manual-test')
);

-- 13. Check if there are any recent article previews that should trigger new suggestions
SELECT 
  COUNT(*) as total_previews,
  COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_previews,
  COUNT(CASE WHEN status = 'approved' THEN 1 END) as approved_previews,
  COUNT(CASE WHEN status = 'rejected' THEN 1 END) as rejected_previews,
  MIN(created_at) as oldest_preview,
  MAX(created_at) as newest_preview
FROM article_previews;

-- 14. Check YouTube channels that should be monitored
SELECT 
  COUNT(*) as total_channels,
  COUNT(CASE WHEN is_active = true THEN 1 END) as active_channels,
  COUNT(CASE WHEN is_active = false THEN 1 END) as inactive_channels
FROM youtube_channels;

-- 15. Check recent YouTube org videos processing
SELECT 
  COUNT(*) as total_videos,
  COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_videos,
  COUNT(CASE WHEN status = 'processed' THEN 1 END) as processed_videos,
  MIN(created_at) as oldest_video,
  MAX(created_at) as newest_video
FROM youtube_org_videos 
WHERE created_at > NOW() - INTERVAL '7 days';
