-- Create limit templates/presets system
CREATE TABLE public.limit_templates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  daily_preview_limit INTEGER NOT NULL DEFAULT 10,
  hourly_preview_limit INTEGER NOT NULL DEFAULT 5,
  monthly_preview_limit INTEGER NOT NULL DEFAULT 100,
  cost_threshold_usd NUMERIC DEFAULT 50.0,
  cooldown_minutes INTEGER DEFAULT 5,
  is_active BOOLEAN DEFAULT true,
  is_default BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create user limit overrides table
CREATE TABLE public.user_limit_overrides (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  template_id UUID REFERENCES public.limit_templates(id),
  daily_preview_limit INTEGER,
  hourly_preview_limit INTEGER,
  monthly_preview_limit INTEGER,
  cost_threshold_usd NUMERIC,
  cooldown_minutes INTEGER,
  is_blocked BOOLEAN DEFAULT false,
  block_reason TEXT,
  expires_at TIMESTAMP WITH TIME ZONE,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(user_id)
);

-- Create system controls table
CREATE TABLE public.system_controls (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  setting_key TEXT NOT NULL UNIQUE,
  setting_value JSONB NOT NULL,
  description TEXT,
  updated_by UUID REFERENCES auth.users(id),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create user generation tracking table
CREATE TABLE public.user_generation_stats (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  generation_date DATE NOT NULL DEFAULT CURRENT_DATE,
  generation_hour INTEGER NOT NULL DEFAULT EXTRACT(HOUR FROM now()),
  previews_generated INTEGER DEFAULT 0,
  cost_incurred_usd NUMERIC DEFAULT 0,
  last_generation_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(user_id, generation_date, generation_hour)
);

-- Create admin action logs table
CREATE TABLE public.admin_action_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  admin_user_id UUID NOT NULL REFERENCES auth.users(id),
  action_type TEXT NOT NULL,
  target_user_id UUID REFERENCES auth.users(id),
  target_resource TEXT,
  action_details JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.limit_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_limit_overrides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_controls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_generation_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_action_logs ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for admin-only access
CREATE POLICY "Admin can manage limit templates" ON public.limit_templates
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM owner_config 
    WHERE owner_user_id = auth.uid()
  )
);

CREATE POLICY "Admin can manage user overrides" ON public.user_limit_overrides
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM owner_config 
    WHERE owner_user_id = auth.uid()
  )
);

CREATE POLICY "Admin can manage system controls" ON public.system_controls
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM owner_config 
    WHERE owner_user_id = auth.uid()
  )
);

CREATE POLICY "Admin can view all generation stats" ON public.user_generation_stats
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM owner_config 
    WHERE owner_user_id = auth.uid()
  )
);

CREATE POLICY "Users can view their own generation stats" ON public.user_generation_stats
FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "System can insert/update generation stats" ON public.user_generation_stats
FOR ALL USING (true);

CREATE POLICY "Admin can view action logs" ON public.admin_action_logs
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM owner_config 
    WHERE owner_user_id = auth.uid()
  )
);

-- Insert default limit templates
INSERT INTO public.limit_templates (name, description, daily_preview_limit, hourly_preview_limit, monthly_preview_limit, cost_threshold_usd, is_default) VALUES
('Free Plan', 'Default limits for free users', 10, 3, 50, 25.0, true),
('Pro Plan', 'Enhanced limits for pro users', 50, 10, 500, 100.0, false),
('VIP Plan', 'Premium limits for VIP users', 200, 25, 2000, 500.0, false),
('Restricted', 'Limited access for problematic users', 2, 1, 10, 5.0, false),
('Emergency', 'Emergency lockdown template', 0, 0, 0, 0, false);

-- Insert default system controls
INSERT INTO public.system_controls (setting_key, setting_value, description) VALUES
('global_generation_enabled', 'true', 'Global switch to enable/disable all content generation'),
('emergency_mode', 'false', 'Emergency mode stops all generation immediately'),
('cost_alert_threshold', '1000', 'Daily cost threshold for alerts in USD'),
('max_concurrent_generations', '10', 'Maximum concurrent generation processes');

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
CREATE TRIGGER update_limit_templates_updated_at BEFORE UPDATE ON public.limit_templates FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_user_limit_overrides_updated_at BEFORE UPDATE ON public.user_limit_overrides FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_user_generation_stats_updated_at BEFORE UPDATE ON public.user_generation_stats FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create function to check user limits
CREATE OR REPLACE FUNCTION public.check_user_generation_limits(
  p_user_id UUID,
  OUT can_generate BOOLEAN,
  OUT reason TEXT,
  OUT limits_info JSONB
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_global_enabled BOOLEAN;
  v_emergency_mode BOOLEAN;
  v_user_limits RECORD;
  v_daily_count INTEGER;
  v_hourly_count INTEGER;
  v_monthly_count INTEGER;
  v_current_date DATE := CURRENT_DATE;
  v_current_hour INTEGER := EXTRACT(HOUR FROM now());
BEGIN
  -- Check global controls
  SELECT (setting_value::TEXT)::BOOLEAN INTO v_global_enabled
  FROM public.system_controls 
  WHERE setting_key = 'global_generation_enabled';
  
  SELECT (setting_value::TEXT)::BOOLEAN INTO v_emergency_mode
  FROM public.system_controls 
  WHERE setting_key = 'emergency_mode';
  
  IF NOT COALESCE(v_global_enabled, true) OR COALESCE(v_emergency_mode, false) THEN
    can_generate := false;
    reason := 'System generation is currently disabled';
    RETURN;
  END IF;
  
  -- Get user limits (override or template)
  SELECT 
    COALESCE(ulo.daily_preview_limit, lt.daily_preview_limit) as daily_limit,
    COALESCE(ulo.hourly_preview_limit, lt.hourly_preview_limit) as hourly_limit,
    COALESCE(ulo.monthly_preview_limit, lt.monthly_preview_limit) as monthly_limit,
    COALESCE(ulo.is_blocked, false) as is_blocked,
    ulo.block_reason
  INTO v_user_limits
  FROM auth.users u
  LEFT JOIN public.user_limit_overrides ulo ON u.id = ulo.user_id
  LEFT JOIN public.limit_templates lt ON (ulo.template_id = lt.id OR (ulo.template_id IS NULL AND lt.is_default = true))
  WHERE u.id = p_user_id
  LIMIT 1;
  
  -- Check if user is blocked
  IF COALESCE(v_user_limits.is_blocked, false) THEN
    can_generate := false;
    reason := COALESCE(v_user_limits.block_reason, 'User is blocked from generating content');
    RETURN;
  END IF;
  
  -- Get current usage counts
  SELECT 
    SUM(CASE WHEN generation_date = v_current_date THEN previews_generated ELSE 0 END),
    SUM(CASE WHEN generation_date = v_current_date AND generation_hour = v_current_hour THEN previews_generated ELSE 0 END),
    SUM(CASE WHEN generation_date >= date_trunc('month', v_current_date)::DATE THEN previews_generated ELSE 0 END)
  INTO v_daily_count, v_hourly_count, v_monthly_count
  FROM public.user_generation_stats
  WHERE user_id = p_user_id;
  
  v_daily_count := COALESCE(v_daily_count, 0);
  v_hourly_count := COALESCE(v_hourly_count, 0);
  v_monthly_count := COALESCE(v_monthly_count, 0);
  
  -- Check limits
  IF v_daily_count >= COALESCE(v_user_limits.daily_limit, 10) THEN
    can_generate := false;
    reason := 'Daily generation limit exceeded';
  ELSIF v_hourly_count >= COALESCE(v_user_limits.hourly_limit, 3) THEN
    can_generate := false;
    reason := 'Hourly generation limit exceeded';
  ELSIF v_monthly_count >= COALESCE(v_user_limits.monthly_limit, 50) THEN
    can_generate := false;
    reason := 'Monthly generation limit exceeded';
  ELSE
    can_generate := true;
    reason := 'Generation allowed';
  END IF;
  
  -- Build limits info
  limits_info := jsonb_build_object(
    'daily_used', v_daily_count,
    'daily_limit', COALESCE(v_user_limits.daily_limit, 10),
    'hourly_used', v_hourly_count,
    'hourly_limit', COALESCE(v_user_limits.hourly_limit, 3),
    'monthly_used', v_monthly_count,
    'monthly_limit', COALESCE(v_user_limits.monthly_limit, 50)
  );
END;
$$;