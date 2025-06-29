
-- Enable the required extensions for cron jobs
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Create a cron job that runs every 6 hours (at minutes 0 of hours 0, 6, 12, 18)
SELECT cron.schedule(
  'youtube-monitoring-schedule',
  '0 */6 * * *', -- Run every 6 hours at minute 0
  $$
  SELECT
    net.http_post(
        url:='https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/schedule-youtube-monitor',
        headers:='{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k"}'::jsonb,
        body:='{"scheduled": true, "trigger": "cron"}'::jsonb
    ) as request_id;
  $$
);
