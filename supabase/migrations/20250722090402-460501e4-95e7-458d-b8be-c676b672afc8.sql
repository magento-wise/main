-- Make all valid API keys available for rotation

-- 1. Update user_api_keys table structure to match rotation system expectations
ALTER TABLE public.user_api_keys 
ADD COLUMN IF NOT EXISTS daily_usage INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS monthly_usage INTEGER DEFAULT 0, 
ADD COLUMN IF NOT EXISTS daily_limit INTEGER DEFAULT 10000,
ADD COLUMN IF NOT EXISTS monthly_limit INTEGER DEFAULT 1000000,
ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'active',
ADD COLUMN IF NOT EXISTS error_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_error TEXT,
ADD COLUMN IF NOT EXISTS quota_reset_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS response_time_ms INTEGER,
ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}';

-- 2. Activate all user YouTube API keys that have valid format
UPDATE public.user_api_keys 
SET 
  is_active = true,
  status = 'active',
  updated_at = now()
WHERE api_provider = 'youtube' 
  AND api_key LIKE 'AIza%' 
  AND length(api_key) >= 35
  AND is_active = false;

-- 3. Activate other valid API keys (OpenAI, Anthropic, etc.)
UPDATE public.user_api_keys 
SET 
  is_active = true,
  status = 'active', 
  updated_at = now()
WHERE api_provider IN ('openai', 'anthropic', 'claude', 'gemini')
  AND (
    (api_provider = 'openai' AND api_key LIKE 'sk-%' AND length(api_key) > 20) OR
    (api_provider IN ('anthropic', 'claude') AND api_key LIKE 'sk-ant-%' AND length(api_key) > 30) OR
    (api_provider = 'gemini' AND api_key LIKE 'AIza%' AND length(api_key) >= 35)
  )
  AND is_active = false;

-- 4. Create a unified view for API key rotation that combines all sources
CREATE OR REPLACE VIEW public.rotation_api_keys AS
SELECT 
  uak.id,
  'user' as source_type,
  uak.user_id,
  uak.api_provider as provider,
  uak.api_name,
  uak.api_key,
  uak.is_active,
  COALESCE(uak.status, 'active') as status,
  COALESCE(uak.daily_usage, 0) as daily_usage,
  COALESCE(uak.monthly_usage, 0) as monthly_usage,
  COALESCE(uak.daily_limit, 10000) as daily_limit,
  COALESCE(uak.monthly_limit, 1000000) as monthly_limit,
  COALESCE(uak.error_count, 0) as error_count,
  uak.last_error,
  uak.last_used_at,
  uak.quota_reset_at,
  uak.response_time_ms,
  COALESCE(uak.metadata, '{}'::jsonb) as metadata,
  uak.created_at,
  uak.updated_at
FROM public.user_api_keys uak
WHERE uak.is_active = true

UNION ALL

SELECT 
  eak.id,
  'external' as source_type,
  NULL as user_id,
  eak.provider::text,
  NULL as api_name,
  eak.api_key,
  CASE WHEN eak.status = 'active' THEN true ELSE false END as is_active,
  eak.status::text,
  eak.daily_usage,
  eak.monthly_usage,
  COALESCE(eak.daily_limit, 10000) as daily_limit,
  COALESCE(eak.monthly_limit, 1000000) as monthly_limit,
  eak.error_count,
  NULL as last_error,
  eak.last_used_at,
  eak.quota_reset_at,
  NULL as response_time_ms,
  COALESCE(eak.metadata, '{}'::jsonb) as metadata,
  eak.created_at,
  eak.updated_at
FROM public.external_api_keys eak
WHERE eak.status = 'active'

UNION ALL

SELECT 
  yak.id,
  'youtube' as source_type,
  NULL as user_id,
  'youtube' as provider,
  NULL as api_name,
  yak.api_key,
  yak.is_active,
  CASE WHEN yak.is_active THEN 'active' ELSE 'inactive' END as status,
  yak.daily_quota_used as daily_usage,
  0 as monthly_usage,
  yak.daily_quota_limit as daily_limit,
  1000000 as monthly_limit,
  yak.error_count,
  yak.last_monitoring_error as last_error,
  yak.last_used_at,
  NULL as quota_reset_at,
  NULL as response_time_ms,
  '{}'::jsonb as metadata,
  yak.created_at,
  yak.updated_at
FROM public.youtube_api_keys yak
WHERE yak.is_active = true;

-- 5. Enable RLS on the view
ALTER VIEW public.rotation_api_keys SET (security_invoker = true);

-- 6. Create RLS policies for the rotation view
CREATE POLICY "Users can view their own keys and system keys in rotation view" 
ON public.rotation_api_keys 
FOR SELECT 
USING (
  source_type IN ('external', 'youtube') OR 
  (source_type = 'user' AND user_id = auth.uid())
);

-- 7. Add indexes for better rotation performance
CREATE INDEX IF NOT EXISTS idx_user_api_keys_rotation 
ON public.user_api_keys(api_provider, is_active, status) 
WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_external_api_keys_rotation 
ON public.external_api_keys(provider, status, daily_usage) 
WHERE status = 'active';

CREATE INDEX IF NOT EXISTS idx_youtube_api_keys_rotation 
ON public.youtube_api_keys(is_active, daily_quota_used, error_count) 
WHERE is_active = true;