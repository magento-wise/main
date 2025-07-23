-- Add unique constraint for provider + api_key combination to prevent duplicates
-- This will allow ON CONFLICT to work properly when upserting API keys
ALTER TABLE public.platform_api_keys 
ADD CONSTRAINT unique_provider_api_key 
UNIQUE (provider, api_key);

-- Add unique constraint for just api_key to handle cases where we need to conflict on the key itself
ALTER TABLE public.platform_api_keys 
ADD CONSTRAINT unique_api_key 
UNIQUE (api_key);