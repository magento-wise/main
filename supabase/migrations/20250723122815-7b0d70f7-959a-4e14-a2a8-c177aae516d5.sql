-- Create system_config table for rotation settings
CREATE TABLE IF NOT EXISTS public.system_config (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  config_key TEXT NOT NULL UNIQUE,
  config_value JSONB NOT NULL DEFAULT '{}',
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.system_config ENABLE ROW LEVEL SECURITY;

-- Create policy for admin access
CREATE POLICY "Admin can manage system config" 
ON public.system_config 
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

-- Enable RLS
ALTER TABLE public.system_health_checks ENABLE ROW LEVEL SECURITY;

-- Create policy for admin access
CREATE POLICY "Admin can view system health checks" 
ON public.system_health_checks 
FOR SELECT 
USING (EXISTS (
  SELECT 1 FROM owner_config 
  WHERE owner_config.owner_user_id = auth.uid()
));

-- Insert default rotation configuration
INSERT INTO public.system_config (config_key, config_value, description) VALUES
('api_key_rotation', '{
  "enabled": true,
  "time_based_rotation_minutes": 30,
  "quota_threshold_percentage": 70,
  "request_count_threshold": 500,
  "error_threshold": 3,
  "auto_recovery_enabled": true,
  "load_balancing_enabled": true
}', 'API Key Rotation Configuration'),
('youtube_api_settings', '{
  "daily_quota_limit": 10000,
  "max_concurrent_requests": 5,
  "retry_attempts": 3,
  "cooldown_minutes": 15
}', 'YouTube API Configuration')
ON CONFLICT (config_key) DO NOTHING;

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

-- Create policy for admin access
CREATE POLICY "Admin can view rotation logs" 
ON public.api_key_rotation_log 
FOR SELECT 
USING (EXISTS (
  SELECT 1 FROM owner_config 
  WHERE owner_config.owner_user_id = auth.uid()
));

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for system_config
CREATE TRIGGER update_system_config_updated_at
    BEFORE UPDATE ON public.system_config
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();