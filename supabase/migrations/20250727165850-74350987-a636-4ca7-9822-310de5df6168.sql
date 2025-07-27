-- Create missing system_config table
CREATE TABLE IF NOT EXISTS public.system_config (
    id SERIAL PRIMARY KEY,
    enable_auto_monitoring BOOLEAN NOT NULL DEFAULT true,
    monitoring_interval_hours INTEGER NOT NULL DEFAULT 6,
    last_global_check TIMESTAMP WITH TIME ZONE,
    default_content_priority INTEGER NOT NULL DEFAULT 50,
    max_concurrent_processing INTEGER NOT NULL DEFAULT 5,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.system_config ENABLE ROW LEVEL SECURITY;

-- Create admin policy
CREATE POLICY "Admin can manage system config" ON public.system_config
FOR ALL USING (
    EXISTS (
        SELECT 1 FROM public.owner_config 
        WHERE owner_user_id = auth.uid()
    )
);

-- Insert default configuration if none exists
INSERT INTO public.system_config (
    enable_auto_monitoring, 
    monitoring_interval_hours, 
    last_global_check,
    default_content_priority,
    max_concurrent_processing
) 
SELECT true, 6, now(), 50, 5
WHERE NOT EXISTS (SELECT 1 FROM public.system_config);