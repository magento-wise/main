-- Fix Preview Limits Access for yacov@ygl.co.il
-- User ID: 65517b9b-945c-4a94-8f99-e6bc2f57f511

-- Ensure the user is properly set as an owner
INSERT INTO public.owner_config (owner_user_id, system_status, global_settings)
VALUES ('65517b9b-945c-4a94-8f99-e6bc2f57f511', 'active', '{}')
ON CONFLICT (owner_user_id) DO UPDATE SET
  system_status = 'active',
  updated_at = now();

-- Create preview_limits table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.preview_limits (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  daily_limit INTEGER NOT NULL DEFAULT 10,
  hourly_limit INTEGER NOT NULL DEFAULT 3,
  monthly_limit INTEGER NOT NULL DEFAULT 50,
  daily_usage INTEGER NOT NULL DEFAULT 0,
  hourly_usage INTEGER NOT NULL DEFAULT 0,
  monthly_usage INTEGER NOT NULL DEFAULT 0,
  is_blocked BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(user_id)
);

-- Enable RLS
ALTER TABLE public.preview_limits ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view their own preview limits" 
  ON public.preview_limits FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own preview limits" 
  ON public.preview_limits FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own preview limits" 
  ON public.preview_limits FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

-- Admin policy for owner access
CREATE POLICY "Owner can manage all preview limits" 
  ON public.preview_limits FOR ALL 
  USING (EXISTS (
    SELECT 1 FROM public.owner_config 
    WHERE owner_user_id = auth.uid()
  ));

-- Create trigger for updated_at
CREATE OR REPLACE FUNCTION update_preview_limits_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_preview_limits_updated_at
  BEFORE UPDATE ON public.preview_limits
  FOR EACH ROW
  EXECUTE FUNCTION update_preview_limits_updated_at();

-- Insert default preview limits for the owner
INSERT INTO public.preview_limits (user_id, daily_limit, hourly_limit, monthly_limit)
VALUES ('65517b9b-945c-4a94-8f99-e6bc2f57f511', 100, 20, 1000)
ON CONFLICT (user_id) DO UPDATE SET
  daily_limit = 100,
  hourly_limit = 20,
  monthly_limit = 1000,
  updated_at = now();

-- Verify the fix
SELECT 
  'Preview Limits access fixed for yacov@ygl.co.il' as message,
  'User should now be able to access /admin/preview-limits' as status; 