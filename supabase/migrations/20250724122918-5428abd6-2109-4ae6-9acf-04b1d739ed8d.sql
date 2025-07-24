-- Add user_id columns to API keys tables to associate keys with users
ALTER TABLE public.platform_api_keys ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);
ALTER TABLE public.external_api_keys ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);

-- Update existing API keys to be owned by the first owner (for migration)
UPDATE public.platform_api_keys 
SET user_id = (SELECT owner_user_id FROM public.owner_config LIMIT 1)
WHERE user_id IS NULL;

UPDATE public.external_api_keys 
SET user_id = (SELECT owner_user_id FROM public.owner_config LIMIT 1)
WHERE user_id IS NULL;

-- Create user-friendly RLS policies for platform_api_keys
DROP POLICY IF EXISTS "Owner can manage all platform API keys" ON public.platform_api_keys;

CREATE POLICY "Users can manage their own platform API keys" ON public.platform_api_keys
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Owners can manage all platform API keys" ON public.platform_api_keys
  FOR ALL USING (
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

-- Create user-friendly RLS policies for external_api_keys  
DROP POLICY IF EXISTS "Owner can manage all external API keys" ON public.external_api_keys;

CREATE POLICY "Users can manage their own external API keys" ON public.external_api_keys
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Owners can manage all external API keys" ON public.external_api_keys
  FOR ALL USING (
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

-- Audit the changes
INSERT INTO public.audit_log (
  action, 
  table_name, 
  user_id, 
  new_values
) VALUES (
  'api_keys_user_association_fix',
  'platform_api_keys,external_api_keys',
  auth.uid(),
  jsonb_build_object(
    'fix_type', 'add_user_id_columns_and_rls_policies',
    'affected_tables', ARRAY['platform_api_keys', 'external_api_keys'],
    'security_level', 'critical',
    'fix_date', NOW()
  )
);