-- Set up automated cron jobs for API key rotation
-- These will run the rotation scheduler automatically

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Schedule time-based rotation every 30 minutes
SELECT cron.schedule(
  'api-rotation-time-based',
  '*/30 * * * *', -- Every 30 minutes
  $$
  SELECT net.http_post(
    url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/rotation-scheduler',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0ODkzMzg0OCwiZXhwIjoyMDY0NTA5ODQ4fQ.YjAWntwbSwKy4ooJOUGRiKhiXfAXqLdmCLYHW2Ym4CY"}'::jsonb,
    body := '{"rotationType": "time_based"}'::jsonb
  ) as request_id;
  $$
);

-- Schedule quota-based rotation every 15 minutes
SELECT cron.schedule(
  'api-rotation-quota-based',
  '*/15 * * * *', -- Every 15 minutes
  $$
  SELECT net.http_post(
    url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/rotation-scheduler',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0ODkzMzg0OCwiZXhwIjoyMDY0NTA5ODQ4fQ.YjAWntwbSwKy4ooJOUGRiKhiXfAXqLdmCLYHW2Ym4CY"}'::jsonb,
    body := '{"rotationType": "quota_based"}'::jsonb
  ) as request_id;
  $$
);

-- Schedule request-based rotation every 10 minutes
SELECT cron.schedule(
  'api-rotation-request-based',
  '*/10 * * * *', -- Every 10 minutes
  $$
  SELECT net.http_post(
    url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/rotation-scheduler',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0ODkzMzg0OCwiZXhwIjoyMDY0NTA5ODQ4fQ.YjAWntwbSwKy4ooJOUGRiKhiXfAXqLdmCLYHW2Ym4CY"}'::jsonb,
    body := '{"rotationType": "request_based"}'::jsonb
  ) as request_id;
  $$
);

-- Schedule auto-recovery every 6 hours
SELECT cron.schedule(
  'api-rotation-auto-recovery',
  '0 */6 * * *', -- Every 6 hours
  $$
  SELECT net.http_post(
    url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/rotation-scheduler',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0ODkzMzg0OCwiZXhwIjoyMDY0NTA5ODQ4fQ.YjAWntwbSwKy4ooJOUGRiKhiXfAXqLdmCLYHW2Ym4CY"}'::jsonb,
    body := '{"rotationType": "auto_recovery"}'::jsonb
  ) as request_id;
  $$
);

-- Schedule comprehensive rotation check every hour (as backup)
SELECT cron.schedule(
  'api-rotation-comprehensive',
  '0 * * * *', -- Every hour
  $$
  SELECT net.http_post(
    url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/rotation-scheduler',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0ODkzMzg0OCwiZXhwIjoyMDY0NTA5ODQ4fQ.YjAWntwbSwKy4ooJOUGRiKhiXfAXqLdmCLYHW2Ym4CY"}'::jsonb,
    body := '{"rotationType": "all"}'::jsonb
  ) as request_id;
  $$
);

-- Create a function to increment request count (for request-based rotation)
CREATE OR REPLACE FUNCTION increment_api_request_count(key_id uuid, increment_amount integer DEFAULT 1)
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
    UPDATE platform_api_keys 
    SET 
        request_count = COALESCE(request_count, 0) + increment_amount,
        last_used_at = NOW()
    WHERE id = key_id;
END;
$$;