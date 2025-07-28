-- Create cron job to automatically re-test failed YouTube API keys every 45 minutes
-- This helps detect false negatives and recover keys that were temporarily unavailable

SELECT cron.schedule(
  'youtube-api-key-retest',
  '*/45 * * * *', -- Every 45 minutes
  $$
  SELECT
    net.http_post(
        url:='https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/youtube-api-key-retest',
        headers:='{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0ODkzMzg0OCwiZXhwIjoyMDY0NTA5ODQ4fQ.YjAWntwbSwKy4ooJOUGRiKhiXfAXqLdmCLYHW2Ym4CY"}'::jsonb,
        body:=concat('{"scheduled": true, "time": "', now(), '"}')::jsonb
    ) as request_id;
  $$
);