-- Create cron job for daily API key validation at 3:00 AM UTC
SELECT cron.schedule(
  'daily-api-key-validation',
  '0 3 * * *', -- 3:00 AM UTC daily
  $$
  SELECT
    net.http_post(
        url:='https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/validate-api-keys',
        headers:='{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k"}'::jsonb,
        body:='{"scheduled": true, "trigger": "cron"}'::jsonb
    ) as request_id;
  $$
);