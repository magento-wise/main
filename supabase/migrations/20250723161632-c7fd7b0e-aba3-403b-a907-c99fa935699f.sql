-- Create table for global scripts that are injected into all pages
CREATE TABLE public.global_scripts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  script_content TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  position TEXT NOT NULL DEFAULT 'body_end', -- 'head_end' or 'body_end'
  priority INTEGER NOT NULL DEFAULT 0, -- Higher numbers load first
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.global_scripts ENABLE ROW LEVEL SECURITY;

-- Only owners can manage global scripts (security sensitive)
CREATE POLICY "Only owners can manage global scripts"
ON public.global_scripts
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.owner_config 
    WHERE owner_config.owner_user_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.owner_config 
    WHERE owner_config.owner_user_id = auth.uid()
  )
);

-- Update trigger for timestamps
CREATE TRIGGER update_global_scripts_updated_at
BEFORE UPDATE ON public.global_scripts
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();