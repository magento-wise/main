-- Create the customers table that's referenced by existing functions
CREATE TABLE public.customers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL,
  company TEXT,
  wordpress_url TEXT,
  wordpress_username TEXT,
  wordpress_password TEXT,
  wordpress_default_category TEXT DEFAULT 'blog',
  publishing_mode TEXT DEFAULT 'manual' CHECK (publishing_mode IN ('automatic', 'manual')),
  automation_status TEXT DEFAULT 'active' CHECK (automation_status IN ('active', 'inactive', 'setup')),
  brand_settings JSONB DEFAULT '{}',
  strategy_settings JSONB,
  airtable_table_id TEXT,
  activepieces_workflow_id TEXT,
  audience_challenges TEXT[],
  audience_aspirations TEXT,
  website_analysis_data JSONB DEFAULT '{}',
  youtube_api_key TEXT,
  plan TEXT DEFAULT 'free' CHECK (plan IN ('free', 'premium')),
  auto_enhance BOOLEAN DEFAULT false,
  welcome_popup_seen BOOLEAN DEFAULT false,
  publishing_interval_days INTEGER DEFAULT 3,
  publishing_time TIME DEFAULT '10:00:00',
  next_publish_date TIMESTAMP WITH TIME ZONE,
  plan_id UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view their own customer data"
  ON public.customers
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own customer data"
  ON public.customers
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own customer data"
  ON public.customers
  FOR UPDATE
  USING (auth.uid() = user_id);

-- Create trigger for updated_at
CREATE TRIGGER update_customers_updated_at
  BEFORE UPDATE ON public.customers
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create trigger to automatically create customer record when user signs up
CREATE OR REPLACE FUNCTION public.handle_new_customer()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.customers (user_id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1))
  )
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_customer();

-- Add missing column to youtube_api_keys table if it doesn't exist
ALTER TABLE youtube_api_keys ADD COLUMN IF NOT EXISTS last_error TEXT;