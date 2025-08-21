-- MANUAL RLS FIX - Run this in Supabase Dashboard SQL Editor
-- This fixes the RLS policies so service role functions can access API keys

-- Drop existing restrictive policies
DROP POLICY IF EXISTS "Users can manage their own platform API keys" ON public.platform_api_keys;
DROP POLICY IF EXISTS "Owners can manage all platform API keys" ON public.platform_api_keys;

-- Create new policies that allow service role access
CREATE POLICY "Service role and owners can access platform API keys" ON public.platform_api_keys
  FOR ALL 
  USING (
    -- Allow service role (no auth.uid() check)
    (auth.role() = 'service_role') OR
    -- Allow authenticated users who are owners
    (auth.uid() IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.owner_config 
      WHERE owner_user_id = auth.uid()
    )) OR
    -- Allow users who own the specific key
    (auth.uid() IS NOT NULL AND user_id = auth.uid())
  )
  WITH CHECK (
    -- Same conditions for updates/inserts
    (auth.role() = 'service_role') OR
    (auth.uid() IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.owner_config 
      WHERE owner_user_id = auth.uid()
    )) OR
    (auth.uid() IS NOT NULL AND user_id = auth.uid())
  );

-- Also fix external_api_keys RLS policies
DROP POLICY IF EXISTS "Owner can manage all external API keys" ON public.external_api_keys;

CREATE POLICY "Service role and owners can access external API keys" ON public.external_api_keys
  FOR ALL 
  USING (
    (auth.role() = 'service_role') OR
    (auth.uid() IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.owner_config 
      WHERE owner_user_id = auth.uid()
    ))
  )
  WITH CHECK (
    (auth.role() = 'service_role') OR
    (auth.uid() IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.owner_config 
      WHERE owner_user_id = auth.uid()
    ))
  );

-- Fix youtube_api_keys RLS policies
DROP POLICY IF EXISTS "Owner can manage YouTube API keys" ON public.youtube_api_keys;
DROP POLICY IF EXISTS "Users can manage their own YouTube API keys" ON public.youtube_api_keys;

CREATE POLICY "Service role and owners can access YouTube API keys" ON public.youtube_api_keys
  FOR ALL 
  USING (
    (auth.role() = 'service_role') OR
    (auth.uid() IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.owner_config 
      WHERE owner_user_id = auth.uid()
    )) OR
    (auth.uid() IS NOT NULL AND user_id = auth.uid())
  )
  WITH CHECK (
    (auth.role() = 'service_role') OR
    (auth.uid() IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.owner_config 
      WHERE owner_user_id = auth.uid()
    )) OR
    (auth.uid() IS NOT NULL AND user_id = auth.uid())
  );

-- Log the RLS fix
INSERT INTO public.audit_log (
  action, 
  table_name, 
  new_values
) VALUES (
  'fix_rls_service_role_access_manual',
  'platform_api_keys,external_api_keys,youtube_api_keys',
  jsonb_build_object(
    'fixed_tables', ARRAY['platform_api_keys', 'external_api_keys', 'youtube_api_keys'],
    'service_role_access', true,
    'owner_access', true,
    'user_access', true,
    'created_at', NOW(),
    'purpose', 'Manual RLS fix to allow Edge Functions to access API keys for job processing'
  )
);

-- Verify the fix by testing access
SELECT 
  'RLS Fix Applied Successfully' as status,
  (SELECT COUNT(*) FROM public.platform_api_keys WHERE provider = 'youtube') as youtube_keys_count,
  (SELECT COUNT(*) FROM public.external_api_keys WHERE provider = 'youtube') as external_keys_count,
  (SELECT COUNT(*) FROM public.youtube_api_keys WHERE is_active = true) as active_youtube_keys,
  NOW() as applied_at; 