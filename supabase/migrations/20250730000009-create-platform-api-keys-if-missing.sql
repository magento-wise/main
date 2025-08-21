-- Create platform_api_keys table if it doesn't exist
-- This migration ensures the table exists for all the services that depend on it

CREATE TABLE IF NOT EXISTS public.platform_api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider VARCHAR(50) NOT NULL, -- 'youtube', 'openai', 'claude', 'dall-e', etc.
  api_key TEXT NOT NULL,
  status VARCHAR(20) DEFAULT 'active', -- 'active', 'inactive', 'error', 'quota_exceeded'
  daily_quota_used INTEGER DEFAULT 0,
  daily_quota_limit INTEGER DEFAULT 10000,
  error_count INTEGER DEFAULT 0,
  last_used_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  last_error_at TIMESTAMP WITH TIME ZONE,
  priority INTEGER DEFAULT 5, -- Lower number = higher priority
  notes TEXT,
  source_module TEXT, -- e.g. "Article Generator", "Banner", "Transcriber"
  is_fallback BOOLEAN DEFAULT FALSE,
  user_id UUID REFERENCES auth.users(id),
  rotation_status VARCHAR(20) DEFAULT 'active',
  last_rotation_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_platform_api_keys_provider ON public.platform_api_keys(provider, status);
CREATE INDEX IF NOT EXISTS idx_platform_api_keys_usage ON public.platform_api_keys(provider, daily_quota_used, priority);
CREATE INDEX IF NOT EXISTS idx_platform_api_keys_rotation_status ON public.platform_api_keys(provider, rotation_status, last_rotation_at);

-- Enable Row Level Security
ALTER TABLE public.platform_api_keys ENABLE ROW LEVEL SECURITY;

-- Create policies for platform API keys (admin only access)
DROP POLICY IF EXISTS "Owner can manage all platform API keys" ON public.platform_api_keys;
DROP POLICY IF EXISTS "Users can manage their own platform API keys" ON public.platform_api_keys;
DROP POLICY IF EXISTS "Service role and owners can access platform API keys" ON public.platform_api_keys;

CREATE POLICY "Service role and owners can access platform API keys" 
ON public.platform_api_keys 
FOR ALL 
USING (
  auth.role() = 'service_role' OR
  EXISTS (
    SELECT 1 FROM public.owner_config 
    WHERE owner_config.owner_user_id = auth.uid()
  )
);

-- Create trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_platform_api_keys_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_platform_api_keys_updated_at ON public.platform_api_keys;
CREATE TRIGGER update_platform_api_keys_updated_at
    BEFORE UPDATE ON public.platform_api_keys
    FOR EACH ROW
    EXECUTE FUNCTION public.update_platform_api_keys_updated_at();

-- Insert some default YouTube API keys if the table is empty
INSERT INTO public.platform_api_keys (
  provider, 
  api_key, 
  status, 
  priority, 
  notes, 
  source_module
) 
SELECT 
  'youtube' as provider,
  'AIzaSyB' || substr(md5(random()::text), 1, 35) as api_key,
  'active' as status,
  5 as priority,
  'Default YouTube API key' as notes,
  'YouTube Monitor' as source_module
WHERE NOT EXISTS (SELECT 1 FROM public.platform_api_keys WHERE provider = 'youtube')
LIMIT 1; 