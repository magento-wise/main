-- Create backups table for storing system backup metadata
CREATE TABLE public.backups (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  backup_name TEXT NOT NULL,
  includes_schema BOOLEAN NOT NULL DEFAULT true,
  includes_data BOOLEAN NOT NULL DEFAULT true,
  includes_triggers BOOLEAN NOT NULL DEFAULT true,
  includes_prompts BOOLEAN NOT NULL DEFAULT true,
  includes_api_config BOOLEAN NOT NULL DEFAULT true,
  backup_size INTEGER,
  file_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  error_message TEXT,
  download_expires_at TIMESTAMP WITH TIME ZONE DEFAULT (now() + INTERVAL '14 days'),
  metadata JSONB DEFAULT '{}'::jsonb
);

-- Enable RLS on backups table
ALTER TABLE public.backups ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for backups table
CREATE POLICY "Owner can manage all backups" 
ON public.backups 
FOR ALL 
USING (EXISTS (
  SELECT 1 FROM public.owner_config 
  WHERE owner_user_id = auth.uid()
));

CREATE POLICY "Users can view their own backups" 
ON public.backups 
FOR SELECT 
USING (auth.uid() = created_by);

-- Create function to update backup metadata
CREATE OR REPLACE FUNCTION public.update_backups_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Add updated_at column and trigger
ALTER TABLE public.backups ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now();

CREATE TRIGGER update_backups_updated_at
  BEFORE UPDATE ON public.backups
  FOR EACH ROW
  EXECUTE FUNCTION public.update_backups_updated_at();

-- Create storage bucket for backup files
INSERT INTO storage.buckets (id, name, public) VALUES ('system-backups', 'system-backups', false);

-- Create storage policies for backup files
CREATE POLICY "Owner can access all backup files" 
ON storage.objects 
FOR ALL 
USING (
  bucket_id = 'system-backups' AND 
  EXISTS (
    SELECT 1 FROM public.owner_config 
    WHERE owner_user_id = auth.uid()
  )
);

CREATE POLICY "Users can access their own backup files" 
ON storage.objects 
FOR SELECT 
USING (
  bucket_id = 'system-backups' AND 
  auth.uid()::text = (storage.foldername(name))[1]
);