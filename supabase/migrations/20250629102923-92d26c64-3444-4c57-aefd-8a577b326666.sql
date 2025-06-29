
-- Check if customers table exists and create it if missing
CREATE TABLE IF NOT EXISTS public.customers (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text NOT NULL,
  company text,
  wordpress_url text,
  wordpress_username text,
  wordpress_password text,
  wordpress_default_category text DEFAULT 'blog',
  publishing_mode text DEFAULT 'manual' CHECK (publishing_mode IN ('automatic', 'manual')),
  automation_status text DEFAULT 'inactive' CHECK (automation_status IN ('active', 'inactive', 'setup')),
  brand_settings jsonb DEFAULT '{}',
  strategy_settings jsonb,
  airtable_table_id text,
  activepieces_workflow_id text,
  audience_challenges text[],
  audience_aspirations text,
  website_analysis_data jsonb DEFAULT '{}',
  youtube_api_key text,
  plan text DEFAULT 'free' CHECK (plan IN ('free', 'premium')),
  auto_enhance boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  UNIQUE(user_id)
);

-- Enable Row Level Security
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for customers table
DROP POLICY IF EXISTS "Users can view their own customer data" ON public.customers;
CREATE POLICY "Users can view their own customer data" 
  ON public.customers 
  FOR SELECT 
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own customer data" ON public.customers;
CREATE POLICY "Users can insert their own customer data" 
  ON public.customers 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own customer data" ON public.customers;
CREATE POLICY "Users can update their own customer data" 
  ON public.customers 
  FOR UPDATE 
  USING (auth.uid() = user_id);

-- Create trigger for updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_customers_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_customers_updated_at_trigger ON public.customers;
CREATE TRIGGER update_customers_updated_at_trigger
    BEFORE UPDATE ON public.customers
    FOR EACH ROW
    EXECUTE FUNCTION public.update_customers_updated_at();

-- Create function to automatically create customer record when user signs up
CREATE OR REPLACE FUNCTION public.handle_new_customer()
RETURNS TRIGGER AS $$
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
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to auto-create customer record
DROP TRIGGER IF EXISTS on_auth_user_created_customer ON auth.users;
CREATE TRIGGER on_auth_user_created_customer
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_customer();
