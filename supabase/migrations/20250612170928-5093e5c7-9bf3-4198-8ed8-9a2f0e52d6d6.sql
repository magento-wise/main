
-- Add YouTube monitoring and processing fields to existing tables
ALTER TABLE public.youtube_channels 
ADD COLUMN IF NOT EXISTS last_checked_at timestamp with time zone DEFAULT now(),
ADD COLUMN IF NOT EXISTS last_video_processed text DEFAULT NULL,
ADD COLUMN IF NOT EXISTS monitoring_enabled boolean DEFAULT true,
ADD COLUMN IF NOT EXISTS min_views_threshold integer DEFAULT 1000,
ADD COLUMN IF NOT EXISTS processing_priority integer DEFAULT 3;

-- Enhance content_queue table for better workflow management
ALTER TABLE public.content_queue 
ADD COLUMN IF NOT EXISTS video_url text,
ADD COLUMN IF NOT EXISTS video_duration integer,
ADD COLUMN IF NOT EXISTS video_views integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS transcript_quality_score float DEFAULT 0.0,
ADD COLUMN IF NOT EXISTS processing_started_at timestamp without time zone,
ADD COLUMN IF NOT EXISTS error_details jsonb DEFAULT '{}',
ADD COLUMN IF NOT EXISTS content_length_target text DEFAULT 'medium';

-- Add API key management table
CREATE TABLE IF NOT EXISTS public.youtube_api_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  api_key text NOT NULL,
  daily_quota_used integer DEFAULT 0,
  daily_quota_limit integer DEFAULT 10000,
  is_active boolean DEFAULT true,
  last_used_at timestamp with time zone DEFAULT now(),
  error_count integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Add indexes for performance optimization
CREATE INDEX IF NOT EXISTS idx_youtube_channels_monitoring ON public.youtube_channels(monitoring_enabled, active_status) WHERE monitoring_enabled = true AND active_status = true;
CREATE INDEX IF NOT EXISTS idx_content_queue_processing ON public.content_queue(status, scheduled_for, priority);
CREATE INDEX IF NOT EXISTS idx_content_queue_customer ON public.content_queue(client_id, status);
CREATE INDEX IF NOT EXISTS idx_articles_customer_status ON public.articles(customer_id, status, created_at);

-- Add system configuration table for global settings
CREATE TABLE IF NOT EXISTS public.system_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  monitoring_interval_hours integer DEFAULT 6,
  max_concurrent_processing integer DEFAULT 5,
  default_content_priority integer DEFAULT 3,
  enable_auto_monitoring boolean DEFAULT true,
  last_global_check timestamp with time zone DEFAULT now(),
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Insert default system configuration
INSERT INTO public.system_config (id) 
SELECT gen_random_uuid() 
WHERE NOT EXISTS (SELECT 1 FROM public.system_config);

-- Add trigger for updating api_keys updated_at
CREATE OR REPLACE FUNCTION update_youtube_api_keys_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_youtube_api_keys_updated_at ON public.youtube_api_keys;
CREATE TRIGGER update_youtube_api_keys_updated_at
    BEFORE UPDATE ON public.youtube_api_keys
    FOR EACH ROW
    EXECUTE FUNCTION update_youtube_api_keys_updated_at();

-- Add RLS policies for new tables (basic security)
ALTER TABLE public.youtube_api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_config ENABLE ROW LEVEL SECURITY;

-- Allow service role to access API keys and config (for edge functions)
CREATE POLICY "Service role can manage API keys" ON public.youtube_api_keys
    FOR ALL USING (true);

CREATE POLICY "Service role can access system config" ON public.system_config
    FOR ALL USING (true);
