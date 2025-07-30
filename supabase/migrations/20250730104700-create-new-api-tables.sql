-- Create separate tables for each API service

-- YouTube API Keys Table
CREATE TABLE public.youtube_api_keys (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id),
  api_key TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled', 'failed', 'rate_limited')),
  daily_quota_limit INTEGER NOT NULL DEFAULT 10000,
  daily_quota_used INTEGER NOT NULL DEFAULT 0,
  error_count INTEGER NOT NULL DEFAULT 0,
  last_used_at TIMESTAMP WITH TIME ZONE,
  last_checked_at TIMESTAMP WITH TIME ZONE,
  notes TEXT,
  is_fallback BOOLEAN NOT NULL DEFAULT false,
  source_module TEXT DEFAULT 'admin_manual',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- OpenAI API Keys Table  
CREATE TABLE public.openai_api_keys (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id),
  api_key TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled', 'failed', 'rate_limited')),
  daily_quota_limit INTEGER NOT NULL DEFAULT 10000,
  daily_quota_used INTEGER NOT NULL DEFAULT 0,
  monthly_quota_limit INTEGER,
  monthly_quota_used INTEGER NOT NULL DEFAULT 0,
  error_count INTEGER NOT NULL DEFAULT 0,
  last_used_at TIMESTAMP WITH TIME ZONE,
  last_checked_at TIMESTAMP WITH TIME ZONE,
  model_preference TEXT DEFAULT 'gpt-4o-mini',
  notes TEXT,
  organization_id TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Google/Gemini API Keys Table
CREATE TABLE public.google_api_keys (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id),
  api_key TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled', 'failed', 'rate_limited')),
  daily_quota_limit INTEGER NOT NULL DEFAULT 10000,
  daily_quota_used INTEGER NOT NULL DEFAULT 0,
  error_count INTEGER NOT NULL DEFAULT 0,
  last_used_at TIMESTAMP WITH TIME ZONE,
  last_checked_at TIMESTAMP WITH TIME ZONE,
  model_preference TEXT DEFAULT 'gemini-pro',
  notes TEXT,
  project_id TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS for all new tables
ALTER TABLE public.youtube_api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.openai_api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.google_api_keys ENABLE ROW LEVEL SECURITY;

-- RLS Policies for YouTube API Keys
CREATE POLICY "Users can manage their own YouTube API keys" 
ON public.youtube_api_keys 
FOR ALL 
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admin can manage all YouTube API keys" 
ON public.youtube_api_keys 
FOR ALL 
USING (EXISTS (SELECT 1 FROM owner_config WHERE owner_user_id = auth.uid()));

CREATE POLICY "Developer bypass for youtube_api_keys" 
ON public.youtube_api_keys 
FOR ALL 
USING (auth.uid() = '65517b9b-945c-4a94-8f99-e6bc2f57f511'::uuid);

-- RLS Policies for OpenAI API Keys
CREATE POLICY "Users can manage their own OpenAI API keys" 
ON public.openai_api_keys 
FOR ALL 
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admin can manage all OpenAI API keys" 
ON public.openai_api_keys 
FOR ALL 
USING (EXISTS (SELECT 1 FROM owner_config WHERE owner_user_id = auth.uid()));

CREATE POLICY "Developer bypass for openai_api_keys" 
ON public.openai_api_keys 
FOR ALL 
USING (auth.uid() = '65517b9b-945c-4a94-8f99-e6bc2f57f511'::uuid);

-- RLS Policies for Google API Keys
CREATE POLICY "Users can manage their own Google API keys" 
ON public.google_api_keys 
FOR ALL 
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admin can manage all Google API keys" 
ON public.google_api_keys 
FOR ALL 
USING (EXISTS (SELECT 1 FROM owner_config WHERE owner_user_id = auth.uid()));

CREATE POLICY "Developer bypass for google_api_keys" 
ON public.google_api_keys 
FOR ALL 
USING (auth.uid() = '65517b9b-945c-4a94-8f99-e6bc2f57f511'::uuid);

-- Add triggers for updated_at timestamps
CREATE TRIGGER update_youtube_api_keys_updated_at
  BEFORE UPDATE ON public.youtube_api_keys
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_openai_api_keys_updated_at
  BEFORE UPDATE ON public.openai_api_keys
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_google_api_keys_updated_at
  BEFORE UPDATE ON public.google_api_keys
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Migrate existing data from platform_api_keys to new tables
INSERT INTO public.youtube_api_keys (user_id, api_key, status, daily_quota_limit, daily_quota_used, error_count, last_used_at, notes, source_module, created_at, updated_at)
SELECT 
  NULL as user_id, -- Will need to be updated manually as platform_api_keys doesn't have user_id
  api_key,
  status,
  daily_quota_limit,
  daily_quota_used,
  error_count,
  last_used_at,
  notes,
  source_module,
  created_at,
  updated_at
FROM public.platform_api_keys
WHERE provider = 'youtube';

INSERT INTO public.openai_api_keys (user_id, api_key, status, daily_quota_limit, daily_quota_used, error_count, last_used_at, notes, created_at, updated_at)
SELECT 
  NULL as user_id, -- Will need to be updated manually
  api_key,
  status,
  daily_quota_limit,
  daily_quota_used,
  error_count,
  last_used_at,
  notes,
  created_at,
  updated_at
FROM public.platform_api_keys
WHERE provider = 'openai';

-- Create indexes for better performance
CREATE INDEX idx_youtube_api_keys_user_id ON public.youtube_api_keys(user_id);
CREATE INDEX idx_youtube_api_keys_status ON public.youtube_api_keys(status);
CREATE INDEX idx_openai_api_keys_user_id ON public.openai_api_keys(user_id);
CREATE INDEX idx_openai_api_keys_status ON public.openai_api_keys(user_id);
CREATE INDEX idx_google_api_keys_user_id ON public.google_api_keys(user_id);
CREATE INDEX idx_google_api_keys_status ON public.google_api_keys(status); 