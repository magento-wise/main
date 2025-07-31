-- Ensure all necessary cron jobs are active for article processing
-- This script will check and create/update cron jobs if needed

-- 1. Check current cron jobs for article processing
SELECT 
    'CURRENT CRON JOBS' as info,
    jobid,
    jobname,
    schedule,
    active,
    last_run,
    next_run
FROM cron.job 
WHERE jobname LIKE '%article%' 
   OR jobname LIKE '%process%'
   OR jobname LIKE '%queue%'
   OR jobname LIKE '%stuck%'
ORDER BY jobname;

-- 2. Create/Update process-queued-articles cron job (every 5 minutes)
-- First, unschedule if exists
SELECT cron.unschedule('process-queued-articles-schedule');

-- Then create new schedule
SELECT cron.schedule(
  'process-queued-articles-schedule',
  '*/5 * * * *', -- Every 5 minutes
  $$
  SELECT net.http_post(
    url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/process-queued-articles',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k"}'::jsonb,
    body := '{"automated": true, "trigger": "cron"}'::jsonb
  ) as request_id;
  $$
);

-- 3. Create/Update auto-fix-stuck-articles cron job (every 15 minutes)
SELECT cron.unschedule('auto-fix-stuck-articles');

SELECT cron.schedule(
  'auto-fix-stuck-articles',
  '*/15 * * * *', -- Every 15 minutes
  $$
  SELECT net.http_post(
    url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/auto-fix-stuck-articles',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0ODkzMzg0OCwiZXhwIjoyMDY0NTA5ODQ4fQ.YjAWntwbSwKy4ooJOUGRiKhiXfAXqLdmCLYHW2Ym4CY"}'::jsonb,
    body := '{"trigger": "cron", "timestamp": "' || now() || '"}'::jsonb
  ) as request_id;
  $$
);

-- 4. Create/Update refresh-stuck-articles-backup cron job (every 10 minutes)
SELECT cron.unschedule('refresh-stuck-articles-backup');

SELECT cron.schedule(
  'refresh-stuck-articles-backup',
  '*/10 * * * *', -- Every 10 minutes
  $$
  SELECT net.http_post(
    url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/refresh-stuck-articles',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0ODkzMzg0OCwiZXhwIjoyMDY0NTA5ODQ4fQ.YjAWntwbSwKy4ooJOUGRiKhiXfAXqLdmCLYHW2Ym4CY"}'::jsonb,
    body := '{"trigger": "cron_backup", "timestamp": "' || now() || '"}'::jsonb
  ) as request_id;
  $$
);

-- 5. Verify all cron jobs are active
SELECT 
    'VERIFIED CRON JOBS' as info,
    jobid,
    jobname,
    schedule,
    active,
    last_run,
    next_run
FROM cron.job 
WHERE jobname IN (
    'process-queued-articles-schedule',
    'auto-fix-stuck-articles',
    'refresh-stuck-articles-backup'
)
ORDER BY jobname;

-- 6. Create a function to manually trigger article processing
CREATE OR REPLACE FUNCTION trigger_article_processing()
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  -- Trigger the process-queued-articles function
  PERFORM net.http_post(
    url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/process-queued-articles',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k"}'::jsonb,
    body := '{"manual": true, "trigger": "function"}'::jsonb
  );
  
  -- Also trigger the auto-fix function
  PERFORM net.http_post(
    url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/auto-fix-stuck-articles',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0ODkzMzg0OCwiZXhwIjoyMDY0NTA5ODQ4fQ.YjAWntwbSwKy4ooJOUGRiKhiXfAXqLdmCLYHW2Ym4CY"}'::jsonb,
    body := '{"trigger": "manual", "timestamp": "' || now() || '"}'::jsonb
  );
END;
$$;

-- 7. Summary
SELECT 
    'CRON JOBS SETUP COMPLETE' as summary,
    'process-queued-articles-schedule: Every 5 minutes' as job1,
    'auto-fix-stuck-articles: Every 15 minutes' as job2,
    'refresh-stuck-articles-backup: Every 10 minutes' as job3,
    'Manual trigger function created: trigger_article_processing()' as manual_function,
    'Next: Run the fix-stuck-generating-articles.sql script' as next_step; 