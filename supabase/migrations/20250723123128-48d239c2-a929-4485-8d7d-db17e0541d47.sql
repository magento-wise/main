-- Create rotation_config table for rotation settings
CREATE TABLE IF NOT EXISTS public.rotation_config (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  config_key TEXT NOT NULL UNIQUE,
  config_value JSONB NOT NULL DEFAULT '{}',
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.rotation_config ENABLE ROW LEVEL SECURITY;

-- Create policy for admin access
CREATE POLICY "Admin can manage rotation config" 
ON public.rotation_config 
FOR ALL 
USING (EXISTS (
  SELECT 1 FROM owner_config 
  WHERE owner_config.owner_user_id = auth.uid()
));

-- Create system_health_checks table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.system_health_checks (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  check_type TEXT NOT NULL,
  status TEXT NOT NULL,
  details JSONB DEFAULT '{}',
  recommendations TEXT[],
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on system_health_checks if not already enabled
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'system_health_checks') THEN
        ALTER TABLE public.system_health_checks ENABLE ROW LEVEL SECURITY;
        
        CREATE POLICY "Admin can view system health checks" 
        ON public.system_health_checks 
        FOR SELECT 
        USING (EXISTS (
          SELECT 1 FROM owner_config 
          WHERE owner_config.owner_user_id = auth.uid()
        ));
    END IF;
END $$;

-- Insert default rotation configuration
INSERT INTO public.rotation_config (config_key, config_value, description) VALUES
('api_key_rotation', '{
  "enabled": true,
  "time_based_rotation_minutes": 30,
  "quota_threshold_percentage": 70,
  "request_count_threshold": 500,
  "error_threshold": 3,
  "auto_recovery_enabled": true,
  "load_balancing_enabled": true,
  "rotation_strategy": "round_robin"
}', 'API Key Rotation Configuration'),
('youtube_api_settings', '{
  "daily_quota_limit": 10000,
  "max_concurrent_requests": 5,
  "retry_attempts": 3,
  "cooldown_minutes": 15
}', 'YouTube API Configuration')
ON CONFLICT (config_key) DO UPDATE SET 
  config_value = EXCLUDED.config_value,
  description = EXCLUDED.description,
  updated_at = now();

-- Create api_key_rotation_log table for tracking rotations
CREATE TABLE IF NOT EXISTS public.api_key_rotation_log (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  rotation_type TEXT NOT NULL, -- 'time_based', 'quota_based', 'request_based', 'error_based'
  from_key_id UUID,
  to_key_id UUID,
  reason TEXT,
  rotation_triggered_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  rotation_completed_at TIMESTAMP WITH TIME ZONE,
  success BOOLEAN DEFAULT false,
  metadata JSONB DEFAULT '{}'
);

-- Enable RLS
ALTER TABLE public.api_key_rotation_log ENABLE ROW LEVEL SECURITY;

-- Create policy for admin access (only if not exists)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'api_key_rotation_log') THEN
        CREATE POLICY "Admin can view rotation logs" 
        ON public.api_key_rotation_log 
        FOR SELECT 
        USING (EXISTS (
          SELECT 1 FROM owner_config 
          WHERE owner_config.owner_user_id = auth.uid()
        ));
    END IF;
END $$;

-- Add rotation tracking columns to platform_api_keys if they don't exist
ALTER TABLE public.platform_api_keys 
ADD COLUMN IF NOT EXISTS request_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_rotation_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
ADD COLUMN IF NOT EXISTS rotation_position INTEGER DEFAULT 0;