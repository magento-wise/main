-- Update cron schedule to use lightweight YouTube scanner
-- This replaces the heavy monitoring with efficient lightweight scanning

-- Remove old monitoring cron jobs
SELECT cron.unschedule('smart-youtube-monitor');
SELECT cron.unschedule('smart-youtube-monitor-peak');
SELECT cron.unschedule('youtube-quota-health-check');

-- Create lightweight scanner cron job (runs every 15 minutes)
SELECT cron.schedule(
  'lightweight-youtube-scanner',
  '*/15 * * * *', -- Every 15 minutes
  $$
  SELECT net.http_post(
    url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/lightweight-youtube-scanner',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0ODkzMzg0OCwiZXhwIjoyMDY0NTA5ODQ4fQ.YjAWntwbSwKy4ooJOUGRiKhiXfAXqLdmCLYHW2Ym4CY"}'::jsonb,
    body := '{"scheduled": true, "trigger": "cron"}'::jsonb
  );
  $$
);

-- Create high-priority scanner (runs every 5 minutes during peak hours)
SELECT cron.schedule(
  'lightweight-youtube-scanner-high',
  '*/5 9-18 * * *', -- Every 5 minutes during business hours (9 AM to 6 PM)
  $$
  SELECT net.http_post(
    url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/lightweight-youtube-scanner',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0ODkzMzg0OCwiZXhwIjoyMDY0NTA5ODQ4fQ.YjAWntwbSwKy4ooJOUGRiKhiXfAXqLdmCLYHW2Ym4CY"}'::jsonb,
    body := '{"scheduled": true, "trigger": "cron_peak", "high_priority": true}'::jsonb
  );
  $$
);

-- Create quota monitoring (runs every hour)
SELECT cron.schedule(
  'youtube-quota-monitor-hourly',
  '0 * * * *', -- Every hour
  $$
  SELECT net.http_post(
    url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/google-cloud-quota-monitor',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0ODkzMzg0OCwiZXhwIjoyMDY0NTA5ODQ4fQ.YjAWntwbSwKy4ooJOUGRiKhiXfAXqLdmCLYHW2Ym4CY"}'::jsonb,
    body := '{"health_check": true, "trigger": "cron_hourly"}'::jsonb
  );
  $$
);

-- Create scan analytics job (runs daily at 3 AM)
SELECT cron.schedule(
  'scan-analytics-daily',
  '0 3 * * *', -- Daily at 3 AM
  $$
  SELECT net.http_post(
    url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/scan-analytics',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0ODkzMzg0OCwiZXhwIjoyMDY0NTA5ODQ4fQ.YjAWntwbSwKy4ooJOUGRiKhiXfAXqLdmCLYHW2Ym4CY"}'::jsonb,
    body := '{"daily_analytics": true, "trigger": "cron_daily"}'::jsonb
  );
  $$
); 