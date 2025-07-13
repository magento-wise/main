-- Create YouTube duration settings table
CREATE TABLE IF NOT EXISTS public.youtube_duration_settings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  min_duration_seconds INTEGER NOT NULL DEFAULT 480, -- 8 minutes
  max_duration_seconds INTEGER NOT NULL DEFAULT 7200, -- 2 hours  
  exclude_shorts BOOLEAN NOT NULL DEFAULT false,
  shorts_max_duration_seconds INTEGER NOT NULL DEFAULT 60,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.youtube_duration_settings ENABLE ROW LEVEL SECURITY;

-- Create policies for admin access
CREATE POLICY "Admin can manage YouTube duration settings" 
ON public.youtube_duration_settings 
FOR ALL 
USING (EXISTS (
  SELECT 1 FROM owner_config 
  WHERE owner_user_id = auth.uid()
));

-- Insert default settings
INSERT INTO public.youtube_duration_settings (min_duration_seconds, max_duration_seconds, exclude_shorts, shorts_max_duration_seconds)
VALUES (480, 7200, false, 60)
ON CONFLICT DO NOTHING;

-- Create trigger for updated_at
CREATE OR REPLACE FUNCTION public.update_youtube_duration_settings_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_youtube_duration_settings_updated_at
BEFORE UPDATE ON public.youtube_duration_settings
FOR EACH ROW
EXECUTE FUNCTION public.update_youtube_duration_settings_updated_at();