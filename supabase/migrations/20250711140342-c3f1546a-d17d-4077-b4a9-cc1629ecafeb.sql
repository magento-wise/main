-- Enable pg_cron and pg_net extensions for scheduled functions
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Create a cron job to sync AI tools every 24 hours at 2 AM UTC
SELECT cron.schedule(
  'sync-ai-tools-daily',
  '0 2 * * *', -- Every day at 2 AM UTC
  $$
  SELECT
    net.http_post(
      url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/sync-ai-tools',
      headers := '{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0ODkzMzg0OCwiZXhwIjoyMDY0NTA5ODQ4fQ.3kT7W-HPB_U7TLrwV9O5oPVOkcv4qCX10JtUwJJ_PGI"}'::jsonb,
      body := '{"user_id": "7e8fedee-58bf-44a7-a8eb-de776671a510", "automated": true}'::jsonb
    ) as request_id;
  $$
);

-- Create a table to track sync history
CREATE TABLE IF NOT EXISTS public.ai_tools_sync_log (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  sync_started_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  sync_completed_at TIMESTAMP WITH TIME ZONE,
  tools_processed INTEGER DEFAULT 0,
  tools_added INTEGER DEFAULT 0,
  tools_updated INTEGER DEFAULT 0,
  success BOOLEAN DEFAULT false,
  error_message TEXT,
  sync_type TEXT DEFAULT 'automated',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on sync log
ALTER TABLE public.ai_tools_sync_log ENABLE ROW LEVEL SECURITY;

-- Create policy for users to view their own sync logs
CREATE POLICY "Users can view their own sync logs" 
  ON public.ai_tools_sync_log 
  FOR SELECT 
  USING (auth.uid() = user_id);

-- Create policy for system to insert sync logs
CREATE POLICY "System can insert sync logs" 
  ON public.ai_tools_sync_log 
  FOR INSERT 
  WITH CHECK (true);