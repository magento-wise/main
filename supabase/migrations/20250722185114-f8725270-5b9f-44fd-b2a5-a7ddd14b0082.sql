-- Create the customers table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  company TEXT,
  phone TEXT,
  website_url TEXT,
  wordpress_url TEXT,
  brand_settings JSONB DEFAULT '{}',
  strategy_settings JSONB DEFAULT '{}',
  automation_status TEXT DEFAULT 'active',
  plan TEXT DEFAULT 'free',
  auto_enhance BOOLEAN DEFAULT false,
  audience_challenges TEXT[] DEFAULT '{}',
  timezone VARCHAR(50) DEFAULT 'UTC',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(user_id),
  UNIQUE(email)
);

-- Enable Row Level Security
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;

-- Add RLS policies
CREATE POLICY "Users can view their own customer record" 
  ON public.customers FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own customer record" 
  ON public.customers FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own customer record" 
  ON public.customers FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Admin policy
CREATE POLICY "Admin can view all customer data" 
  ON public.customers FOR SELECT 
  USING (EXISTS (
    SELECT 1 FROM owner_config WHERE owner_user_id = auth.uid()
  ));

-- Add a trigger to create a customer record when a user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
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

-- Add comment for timezone column
COMMENT ON COLUMN customers.timezone IS 'User timezone preference for displaying dates and times';

-- Create a trigger to create a customer record for new users
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();