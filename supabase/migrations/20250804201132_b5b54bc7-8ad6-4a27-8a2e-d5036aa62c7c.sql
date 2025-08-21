-- Create missing system_config table that edge functions need
CREATE TABLE IF NOT EXISTS public.system_config (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  enable_auto_monitoring boolean NOT NULL DEFAULT true,
  last_global_check timestamp with time zone DEFAULT now(),
  monitoring_interval_hours integer NOT NULL DEFAULT 1,
  default_content_priority integer NOT NULL DEFAULT 50,
  max_concurrent_processing integer NOT NULL DEFAULT 5,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Insert default configuration
INSERT INTO public.system_config (
  enable_auto_monitoring,
  last_global_check,
  monitoring_interval_hours,
  default_content_priority,
  max_concurrent_processing
) VALUES (
  true,
  NOW(),
  1,
  50,
  5
) ON CONFLICT (id) DO NOTHING;

-- Enable RLS
ALTER TABLE public.system_config ENABLE ROW LEVEL SECURITY;

-- Create policies for system_config
CREATE POLICY "Owner can manage system config" ON public.system_config
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.owner_config 
      WHERE owner_config.owner_user_id = auth.uid()
    )
  );

CREATE POLICY "Developer bypass for system_config" ON public.system_config
  FOR ALL USING (auth.uid() = '65517b9b-945c-4a94-8f99-e6bc2f57f511');

-- Test that we can now call the generation function manually
SELECT id, title, workflow_stage, status, 
  EXTRACT(EPOCH FROM (NOW() - queued_for_generation_at))/3600 as hours_stuck
FROM articles 
WHERE workflow_stage = 'generating_full_article'
AND status = 'pending'
ORDER BY queued_for_generation_at ASC
LIMIT 5;