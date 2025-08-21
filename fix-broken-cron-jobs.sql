-- Fix the broken YouTube monitoring cron jobs
-- This replaces placeholder tokens with real service role keys and correct URLs

-- Fix Job #42 (youtube-monitoring-schedule) - Replace placeholder token with real service role key
SELECT cron.alter_job(
  job_id := 42,
  schedule := '*/15 * * * *',
  command := $$
    SELECT net.http_post(
      url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/youtube-monitor',
      headers := '{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0ODkzMzg0OCwiZXhwIjoyMDY0NTA5ODQ4fQ.YjAWntwbSwKy4ooJOUGRiKhiXfAXqLdmCLYHW2Ym4CY"}'::jsonb,
      body := '{"trigger": "cron", "automated": true}'::jsonb
    );
  $$
);

-- Fix Job #41 (schedule-youtube-monitor) - Update to use correct Edge Function URL
SELECT cron.alter_job(
  job_id := 41,
  schedule := '*/15 * * * *',
  command := $$
    SELECT net.http_post(
      url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/youtube-monitor',
      headers := '{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0ODkzMzg0OCwiZXhwIjoyMDY0NTA5ODQ4fQ.YjAWntwbSwKy4ooJOUGRiKhiXfAXqLdmCLYHW2Ym4CY"}'::jsonb,
      body := '{"scheduled": true, "trigger": "cron", "automated": true}'::jsonb
    );
  $$
);

-- Verify the fixes by checking the updated jobs
SELECT 
  jobid,
  schedule,
  command,
  active
FROM cron.job 
WHERE jobid IN (41, 42)
ORDER BY jobid;
