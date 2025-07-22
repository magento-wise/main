-- Create the missing system_config table
CREATE TABLE public.system_config (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  enable_auto_monitoring BOOLEAN DEFAULT true,
  last_global_check TIMESTAMP WITH TIME ZONE,
  monitoring_interval_hours INTEGER DEFAULT 1,
  default_content_priority INTEGER DEFAULT 50,
  max_concurrent_processing INTEGER DEFAULT 5,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.system_config ENABLE ROW LEVEL SECURITY;

-- Create RLS policies - only admins can manage system config
CREATE POLICY "Admin can manage system config"
  ON public.system_config
  FOR ALL
  USING (EXISTS (
    SELECT 1 FROM owner_config 
    WHERE owner_config.owner_user_id = auth.uid()
  ));

-- Insert default configuration
INSERT INTO public.system_config (
  enable_auto_monitoring,
  monitoring_interval_hours,
  default_content_priority,
  max_concurrent_processing
) VALUES (
  true,
  1,
  50,
  5
);

-- Create trigger for updated_at
CREATE TRIGGER update_system_config_updated_at
  BEFORE UPDATE ON public.system_config
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();