-- First, let's identify and remove duplicate API keys, keeping only the most recent one
WITH duplicates AS (
  SELECT 
    id,
    api_key,
    provider,
    ROW_NUMBER() OVER (
      PARTITION BY provider, api_key 
      ORDER BY created_at DESC, updated_at DESC
    ) as rn
  FROM public.platform_api_keys
)
DELETE FROM public.platform_api_keys 
WHERE id IN (
  SELECT id FROM duplicates WHERE rn > 1
);

-- Now add the unique constraints
ALTER TABLE public.platform_api_keys 
ADD CONSTRAINT unique_provider_api_key 
UNIQUE (provider, api_key);

-- Add constraint for api_key only (in case we need to conflict on just the key)
ALTER TABLE public.platform_api_keys 
ADD CONSTRAINT unique_api_key 
UNIQUE (api_key);