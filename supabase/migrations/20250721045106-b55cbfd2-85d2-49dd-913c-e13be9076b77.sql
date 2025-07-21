-- Enable pg_cron extension for scheduled tasks
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Create a cron job to monitor YouTube quota every 2 hours
-- This will run at minutes 0 and 30 of every hour from 6 AM to 11 PM (to avoid night time processing)
SELECT cron.schedule(
  'youtube-quota-monitor',
  '0 6-23/2 * * *', -- Every 2 hours from 6 AM to 11 PM
  $$
  SELECT
    net.http_post(
        url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/youtube-quota-monitor',
        headers := '{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0ODkzMzg0OCwiZXhwIjoyMDY0NTA5ODQ4fQ.YjAWntwbSwKy4ooJOUGRiKhiXfAXqLdmCLYHW2Ym4CY"}'::jsonb,
        body := '{"source": "cron_scheduler"}'::jsonb
    ) as request_id;
  $$
);

-- Also create a more frequent check during peak hours (every 30 minutes from 9 AM to 6 PM)
SELECT cron.schedule(
  'youtube-quota-monitor-peak',
  '0,30 9-18 * * *', -- Every 30 minutes during peak hours (9 AM to 6 PM)
  $$
  SELECT
    net.http_post(
        url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/youtube-quota-monitor',
        headers := '{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0ODkzMzg0OCwiZXhwIjoyMDY0NTA5ODQ4fQ.YjAWntwbSwKy4ooJOUGRiKhiXfAXqLdmCLYHW2Ym4CY"}'::jsonb,
        body := '{"source": "cron_scheduler_peak"}'::jsonb
    ) as request_id;
  $$
);

-- Create a system health check table to track automated actions
CREATE TABLE IF NOT EXISTS system_health_checks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  check_type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'completed',
  details JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  next_check_at TIMESTAMP WITH TIME ZONE,
  error_message TEXT
);

-- Enable RLS on system health checks
ALTER TABLE system_health_checks ENABLE ROW LEVEL SECURITY;

-- Create policy for system health checks (admin only)
CREATE POLICY "Admin can manage system health checks" ON system_health_checks
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM owner_config 
    WHERE owner_user_id = auth.uid()
  )
);

-- Insert initial health check record for quota monitoring
INSERT INTO system_health_checks (check_type, status, details, next_check_at) 
VALUES (
  'youtube_quota_monitor',
  'scheduled',
  '{"description": "Automated YouTube quota monitoring", "threshold": 80, "enabled": true}',
  NOW() + INTERVAL '2 hours'
) ON CONFLICT DO NOTHING;