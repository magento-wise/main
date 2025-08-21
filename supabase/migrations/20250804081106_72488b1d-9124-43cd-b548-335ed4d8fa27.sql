-- Create platform_api_keys table that many components are expecting
-- This is a temporary fix to resolve build errors blocking the approval functionality

CREATE TABLE IF NOT EXISTS public.platform_api_keys (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    provider text NOT NULL,
    api_key text NOT NULL,
    status text DEFAULT 'active'::text,
    daily_quota_used integer DEFAULT 0,
    daily_quota_limit integer DEFAULT 10000,
    error_count integer DEFAULT 0,
    last_used_at timestamp with time zone DEFAULT now(),
    last_error_at timestamp with time zone,
    priority integer DEFAULT 1,
    notes text,
    source_module text,
    is_fallback boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    request_count integer DEFAULT 0,
    last_rotation_at timestamp with time zone DEFAULT now(),
    rotation_position integer DEFAULT 0,
    user_id uuid,
    rotation_status text DEFAULT 'in_use'::text,
    quota_exceeded boolean DEFAULT false,
    last_error text,
    last_checked_at timestamp with time zone
);

-- Enable RLS
ALTER TABLE public.platform_api_keys ENABLE ROW LEVEL SECURITY;

-- Create RLS policies similar to youtube_api_keys
CREATE POLICY "Users can manage their own platform API keys" 
ON public.platform_api_keys 
FOR ALL 
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Developers can manage all platform API keys" 
ON public.platform_api_keys 
FOR ALL 
USING (auth.uid() = '65517b9b-945c-4a94-8f99-e6bc2f57f511'::uuid);

-- Add unique constraint on provider + api_key
ALTER TABLE public.platform_api_keys 
ADD CONSTRAINT platform_api_keys_provider_api_key_unique 
UNIQUE (provider, api_key);

-- Copy existing data from youtube_api_keys to platform_api_keys
INSERT INTO public.platform_api_keys (
    provider,
    api_key,
    status,
    daily_quota_used,
    daily_quota_limit,
    error_count,
    last_used_at,
    last_error_at,
    priority,
    notes,
    source_module,
    is_fallback,
    created_at,
    updated_at,
    request_count,
    last_rotation_at,
    rotation_position,
    user_id,
    rotation_status,
    quota_exceeded,
    last_error,
    last_checked_at
)
SELECT 
    provider,
    api_key,
    status,
    daily_quota_used,
    daily_quota_limit,
    error_count,
    last_used_at,
    last_error_at,
    priority,
    notes,
    source_module,
    is_fallback,
    created_at,
    updated_at,
    request_count,
    last_rotation_at,
    rotation_position,
    user_id,
    rotation_status,
    quota_exceeded,
    last_error,
    last_checked_at
FROM public.youtube_api_keys
ON CONFLICT (provider, api_key) DO NOTHING;