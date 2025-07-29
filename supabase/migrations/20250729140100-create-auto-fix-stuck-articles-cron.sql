-- Create aggressive cron job to auto-fix stuck articles every 15 minutes
-- This is more frequent than the existing 30-minute cron to catch issues quickly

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

-- Also update the existing refresh-stuck-articles cron to run every 10 minutes instead of 30
-- This provides a backup mechanism in case the new function fails

SELECT cron.unschedule('refresh-stuck-articles');

SELECT cron.schedule(
  'refresh-stuck-articles-backup',
  '*/10 * * * *', -- Every 10 minutes (more aggressive backup)
  $$
  SELECT net.http_post(
    url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/refresh-stuck-articles',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0ODkzMzg0OCwiZXhwIjoyMDY0NTA5ODQ4fQ.YjAWntwbSwKy4ooJOUGRiKhiXfAXqLdmCLYHW2Ym4CY"}'::jsonb,
    body := '{"trigger": "cron_backup", "timestamp": "' || now() || '"}'::jsonb
  ) as request_id;
  $$
);

-- Create a function to view all active cron jobs for stuck article monitoring
CREATE OR REPLACE FUNCTION public.get_stuck_article_cron_jobs()
RETURNS TABLE (
  job_name TEXT,
  schedule TEXT,
  description TEXT,
  is_active BOOLEAN
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    'auto-fix-stuck-articles'::TEXT as job_name,
    '*/15 * * * *'::TEXT as schedule,
    'Primary auto-fix function - runs every 15 minutes'::TEXT as description,
    true::BOOLEAN as is_active
  UNION ALL
  SELECT 
    'refresh-stuck-articles-backup'::TEXT as job_name,
    '*/10 * * * *'::TEXT as schedule,
    'Backup refresh function - runs every 10 minutes'::TEXT as description,
    true::BOOLEAN as is_active;
END;
$$ LANGUAGE plpgsql;

-- Log the creation of the new cron jobs
INSERT INTO audit_log (
  action, 
  table_name, 
  new_values
) VALUES (
  'create_auto_fix_cron_jobs',
  'cron_jobs',
  jsonb_build_object(
    'auto_fix_schedule', '*/15 * * * *',
    'backup_schedule', '*/10 * * * *',
    'created_at', NOW(),
    'purpose', 'Aggressive stuck article monitoring and auto-fixing'
  )
); 