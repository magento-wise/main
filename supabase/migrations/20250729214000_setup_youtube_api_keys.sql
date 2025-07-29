-- Create YouTube API keys table
CREATE TABLE IF NOT EXISTS public.youtube_api_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  api_key text NOT NULL UNIQUE,
  daily_quota_used integer DEFAULT 0,
  daily_quota_limit integer DEFAULT 10000,
  is_active boolean DEFAULT true,
  last_used_at timestamp with time zone DEFAULT now(),
  error_count integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Create trigger for updating updated_at
CREATE OR REPLACE FUNCTION update_youtube_api_keys_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_youtube_api_keys_updated_at ON public.youtube_api_keys;
CREATE TRIGGER update_youtube_api_keys_updated_at
    BEFORE UPDATE ON public.youtube_api_keys
    FOR EACH ROW
    EXECUTE FUNCTION update_youtube_api_keys_updated_at();

-- Enable RLS
ALTER TABLE public.youtube_api_keys ENABLE ROW LEVEL SECURITY;

-- Allow service role to access API keys (for edge functions)
CREATE POLICY "Service role can manage API keys" ON public.youtube_api_keys
    FOR ALL USING (true);

-- Insert a test YouTube API key (this is a placeholder - you'll need to replace with a real one)
INSERT INTO public.youtube_api_keys (api_key, is_active, daily_quota_limit) 
VALUES ('AIzaSyCtest123456789012345678901234567890', true, 10000)
ON CONFLICT (api_key) DO NOTHING;

-- Create owner_config table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.owner_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id uuid REFERENCES auth.users(id),
  openai_api_key text,
  claude_api_key text,
  activepieces_api_key text,
  activepieces_workspace_id text,
  system_status text DEFAULT 'active',
  global_settings jsonb DEFAULT '{}',
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Enable RLS for owner_config
ALTER TABLE public.owner_config ENABLE ROW LEVEL SECURITY;

-- Allow service role to access owner config
CREATE POLICY "Service role can access owner config" ON public.owner_config
    FOR ALL USING (true);

-- Create customers table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id),
  email text NOT NULL,
  full_name text NOT NULL,
  company text,
  plan text DEFAULT 'free',
  strategy_settings jsonb DEFAULT '{}',
  brand_settings jsonb DEFAULT '{}',
  website_analysis_data jsonb DEFAULT '{}',
  youtube_api_key text,
  wordpress_url text,
  wordpress_username text,
  wordpress_password text,
  wordpress_default_category text,
  activepieces_workflow_id text,
  airtable_table_id text,
  automation_status text,
  auto_enhance boolean DEFAULT false,
  audience_aspirations text,
  audience_challenges text[],
  publishing_mode text,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Enable RLS for customers
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;

-- Allow service role to access customers
CREATE POLICY "Service role can access customers" ON public.customers
    FOR ALL USING (true);

-- Create youtube_channels table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.youtube_channels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid REFERENCES public.customers(id),
  channel_id text NOT NULL,
  channel_name text NOT NULL,
  channel_url text,
  avatar_url text,
  subscriber_count integer DEFAULT 0,
  video_count integer DEFAULT 0,
  view_count integer DEFAULT 0,
  active_status boolean DEFAULT true,
  monitoring_enabled boolean DEFAULT true,
  last_checked_at timestamp with time zone DEFAULT now(),
  last_video_processed text,
  min_views_threshold integer DEFAULT 1000,
  processing_priority integer DEFAULT 3,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Enable RLS for youtube_channels
ALTER TABLE public.youtube_channels ENABLE ROW LEVEL SECURITY;

-- Allow service role to access youtube_channels
CREATE POLICY "Service role can access youtube_channels" ON public.youtube_channels
    FOR ALL USING (true); 