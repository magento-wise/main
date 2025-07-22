-- Check for problematic view with SECURITY DEFINER and fix it
-- This addresses the Security Definer View linter warning

-- First, let's see if we have any views with SECURITY DEFINER
DO $$
DECLARE
    view_record RECORD;
    view_def TEXT;
BEGIN
    FOR view_record IN 
        SELECT schemaname, viewname 
        FROM pg_views 
        WHERE schemaname = 'public'
    LOOP
        -- Get the view definition to check for SECURITY DEFINER
        EXECUTE format('SELECT pg_get_viewdef(%I.%I)', view_record.schemaname, view_record.viewname) INTO view_def;
        
        IF view_def ILIKE '%SECURITY DEFINER%' THEN
            RAISE NOTICE 'Found SECURITY DEFINER view: %.%', view_record.schemaname, view_record.viewname;
            -- Drop and recreate without SECURITY DEFINER
            EXECUTE format('DROP VIEW IF EXISTS %I.%I CASCADE', view_record.schemaname, view_record.viewname);
        END IF;
    END LOOP;
END $$;

-- Recreate the rotation_api_keys view without SECURITY DEFINER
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
CREATE POLICY "Admin can view API keys" 
ON youtube_api_keys 
FOR SELECT 
USING (
    EXISTS (
        SELECT 1 FROM owner_config 
        WHERE owner_config.owner_user_id = auth.uid()
    )
);