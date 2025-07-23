-- Enable pg_cron extension for scheduled tasks
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Enable pg_net extension for HTTP requests
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Create system_config table if it doesn't exist (fixing the error in logs)
CREATE TABLE IF NOT EXISTS public.system_config (
  id SERIAL PRIMARY KEY,
  enable_auto_monitoring BOOLEAN DEFAULT true,
  last_global_check TIMESTAMP WITH TIME ZONE DEFAULT now(),
  monitoring_interval_hours INTEGER DEFAULT 1,
  default_content_priority INTEGER DEFAULT 50,
  max_concurrent_processing INTEGER DEFAULT 5,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on system_config
ALTER TABLE public.system_config ENABLE ROW LEVEL SECURITY;

-- Create RLS policy for system_config (admin only)
CREATE POLICY "Only authenticated users can view system config"
ON public.system_config
FOR SELECT
TO authenticated
USING (true);

-- Insert default config if none exists
INSERT INTO public.system_config (
  enable_auto_monitoring,
  monitoring_interval_hours,
  default_content_priority,
  max_concurrent_processing
)
SELECT true, 1, 50, 5
WHERE NOT EXISTS (SELECT 1 FROM public.system_config);

-- Create the cron job to check YouTube API quota every 30 minutes
SELECT cron.schedule(
  'youtube-quota-monitor-30min',
  '*/30 * * * *', -- Every 30 minutes
  $$
  SELECT
    net.http_post(
        url:='https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/google-cloud-quota-monitor',
        headers:='{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg5MzM4NDgsImV4cCI6MjA2NDUwOTg0OH0.fa0KL3tXe8wfkXa0scHYbKAF6o2JS25f8t3KInSqZ5k"}'::jsonb,
        body:='{"automated": true}'::jsonb
    ) as request_id;
  $$
);

-- Create a function to view active cron jobs
CREATE OR REPLACE FUNCTION public.get_active_cron_jobs()
RETURNS TABLE(
  jobid bigint,
  schedule text,
  command text,
  jobname text,
  active boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    cron.jobid,
    cron.schedule,
    cron.command,
    cron.jobname,
    cron.active
  FROM cron.job;
END;
$$;