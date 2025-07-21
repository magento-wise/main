-- Create enum for API providers
CREATE TYPE public.api_provider_type AS ENUM (
  'openai',
  'youtube', 
  'anthropic',
  'claude',
  'dalle',
  'resend',
  'gemini',
  'deepseek',
  'xai',
  'eleven_labs',
  'huggingface',
  'perplexity'
);

-- Create enum for API key status
CREATE TYPE public.api_key_status AS ENUM (
  'active',
  'rate_limited',
  'invalid',
  'disabled'
);

-- Create external_api_keys table for universal API key rotation (owner-only)
CREATE TABLE public.external_api_keys (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  provider api_provider_type NOT NULL,
  api_key TEXT NOT NULL,
  status api_key_status NOT NULL DEFAULT 'active',
  last_used_at TIMESTAMP WITH TIME ZONE,
  error_count INTEGER NOT NULL DEFAULT 0,
  quota_reset_at TIMESTAMP WITH TIME ZONE,
  daily_usage INTEGER NOT NULL DEFAULT 0,
  monthly_usage INTEGER NOT NULL DEFAULT 0,
  daily_limit INTEGER DEFAULT 10000,
  monthly_limit INTEGER DEFAULT 1000000,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX idx_external_api_keys_provider_status ON public.external_api_keys (provider, status);
CREATE INDEX idx_external_api_keys_last_used ON public.external_api_keys (last_used_at);
CREATE INDEX idx_external_api_keys_status_error_count ON public.external_api_keys (status, error_count);

-- Enable RLS
ALTER TABLE public.external_api_keys ENABLE ROW LEVEL SECURITY;

-- Create RLS policies - restrict to owner only
CREATE POLICY "Owner can manage all external API keys" 
ON public.external_api_keys 
FOR ALL 
USING (
  EXISTS (
    SELECT 1 FROM public.owner_config 
    WHERE owner_user_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.owner_config 
    WHERE owner_user_id = auth.uid()
  )
);

-- Create trigger to automatically update the updated_at column
CREATE TRIGGER update_external_api_keys_updated_at
    BEFORE UPDATE ON public.external_api_keys
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- Create function to reset daily usage counters (to be called by cron)
CREATE OR REPLACE FUNCTION public.reset_daily_api_usage()
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  UPDATE public.external_api_keys 
  SET daily_usage = 0,
      status = 'active'
  WHERE status = 'rate_limited' 
    AND quota_reset_at <= now()
    AND quota_reset_at IS NOT NULL;
    
  -- Reset quota_reset_at for next day
  UPDATE public.external_api_keys 
  SET quota_reset_at = (CURRENT_DATE + INTERVAL '1 day')::timestamp with time zone
  WHERE quota_reset_at <= now() 
    AND quota_reset_at IS NOT NULL;
END;
$$;

-- Create function to reset monthly usage counters (to be called by cron)
CREATE OR REPLACE FUNCTION public.reset_monthly_api_usage()
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  UPDATE public.external_api_keys 
  SET monthly_usage = 0,
      status = CASE 
        WHEN status = 'rate_limited' THEN 'active'
        ELSE status
      END
  WHERE date_trunc('month', now()) > date_trunc('month', updated_at);
END;
$$;