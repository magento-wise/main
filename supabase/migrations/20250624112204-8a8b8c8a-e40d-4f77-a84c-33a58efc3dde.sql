
-- Create the user_wp_credentials table
CREATE TABLE public.user_wp_credentials (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  wp_url text NOT NULL,
  wp_username text NOT NULL,
  wp_password text NOT NULL,
  status text NOT NULL DEFAULT 'disconnected',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.user_wp_credentials ENABLE ROW LEVEL SECURITY;

-- Create policies for RLS
CREATE POLICY "Users can view their own WordPress credentials" 
  ON public.user_wp_credentials 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own WordPress credentials" 
  ON public.user_wp_credentials 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own WordPress credentials" 
  ON public.user_wp_credentials 
  FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own WordPress credentials" 
  ON public.user_wp_credentials 
  FOR DELETE 
  USING (auth.uid() = user_id);

-- Add trigger for updated_at
CREATE OR REPLACE FUNCTION update_user_wp_credentials_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_user_wp_credentials_updated_at
    BEFORE UPDATE ON public.user_wp_credentials
    FOR EACH ROW
    EXECUTE PROCEDURE update_user_wp_credentials_updated_at();
