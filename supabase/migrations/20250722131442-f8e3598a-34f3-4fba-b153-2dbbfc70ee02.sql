-- Fix the Security Definer View issue
-- Drop and recreate the rotation_api_keys view without SECURITY DEFINER

DROP VIEW IF EXISTS public.rotation_api_keys CASCADE;

CREATE VIEW public.rotation_api_keys AS 
SELECT 
    id,
    concat(left(api_key, 8), '...') AS api_key_masked,
    'youtube'::text AS provider,
    CASE
        WHEN is_active THEN 'active'::text
        ELSE 'inactive'::text
    END AS status,
    daily_quota_used,
    daily_quota_limit,
    error_count,
    last_used_at,
    created_at,
    updated_at
FROM youtube_api_keys;

-- Enable RLS on the underlying table if not already enabled
ALTER TABLE youtube_api_keys ENABLE ROW LEVEL SECURITY;

-- Create RLS policy for the view access through the underlying table
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE schemaname = 'public' 
        AND tablename = 'youtube_api_keys' 
        AND policyname = 'Admin can view API keys'
    ) THEN
        EXECUTE 'CREATE POLICY "Admin can view API keys" ON youtube_api_keys FOR SELECT USING (EXISTS (SELECT 1 FROM owner_config WHERE owner_config.owner_user_id = auth.uid()))';
    END IF;
END $$;