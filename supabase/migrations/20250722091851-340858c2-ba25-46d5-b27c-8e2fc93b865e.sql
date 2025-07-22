-- Create platform_api_keys table for centralized API key management
CREATE TABLE public.platform_api_keys (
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
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create indexes for better performance
CREATE INDEX idx_platform_api_keys_provider ON public.platform_api_keys(provider, status);
CREATE INDEX idx_platform_api_keys_usage ON public.platform_api_keys(provider, daily_quota_used, priority);

-- Enable Row Level Security
ALTER TABLE public.platform_api_keys ENABLE ROW LEVEL SECURITY;

-- Create policies for platform API keys (admin only access)
CREATE POLICY "Owner can manage all platform API keys" 
ON public.platform_api_keys 
FOR ALL 
USING (EXISTS (
  SELECT 1 FROM public.owner_config 
  WHERE owner_config.owner_user_id = auth.uid()
));

-- Create trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_platform_api_keys_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_platform_api_keys_updated_at
    BEFORE UPDATE ON public.platform_api_keys
    FOR EACH ROW
    EXECUTE FUNCTION public.update_platform_api_keys_updated_at();