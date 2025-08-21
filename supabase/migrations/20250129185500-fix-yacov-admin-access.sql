-- Fix Admin Access for yacov@ygl.co.il
-- This migration ensures the user has full access to all admin pages and menus

-- Step 1: Ensure user is in owner_config table
INSERT INTO public.owner_config (
  owner_user_id,
  system_status,
  global_settings,
  created_at,
  updated_at
) VALUES (
  '65517b9b-945c-4a94-8f99-e6bc2f57f511', -- yacov@ygl.co.il user ID
  'active',
  '{}',
  NOW(),
  NOW()
) ON CONFLICT (owner_user_id) DO UPDATE SET
  system_status = 'active',
  updated_at = NOW();

-- Step 2: Grant all privileges to the user
INSERT INTO public.user_privileges (
  user_id,
  privilege,
  granted_by,
  granted_at,
  expires_at,
  is_active,
  notes
) VALUES 
  ('65517b9b-945c-4a94-8f99-e6bc2f57f511', 'admin_full_access', NULL, NOW(), NULL, true, 'Full admin access granted'),
  ('65517b9b-945c-4a94-8f99-e6bc2f57f511', 'view_all_users', NULL, NOW(), NULL, true, 'Can view all users'),
  ('65517b9b-945c-4a94-8f99-e6bc2f57f511', 'manage_users', NULL, NOW(), NULL, true, 'Can manage users'),
  ('65517b9b-945c-4a94-8f99-e6bc2f57f511', 'delete_users', NULL, NOW(), NULL, true, 'Can delete users'),
  ('65517b9b-945c-4a94-8f99-e6bc2f57f511', 'view_content', NULL, NOW(), NULL, true, 'Can view all content'),
  ('65517b9b-945c-4a94-8f99-e6bc2f57f511', 'manage_content', NULL, NOW(), NULL, true, 'Can manage all content'),
  ('65517b9b-945c-4a94-8f99-e6bc2f57f511', 'delete_content', NULL, NOW(), NULL, true, 'Can delete content'),
  ('65517b9b-945c-4a94-8f99-e6bc2f57f511', 'view_analytics', NULL, NOW(), NULL, true, 'Can view analytics'),
  ('65517b9b-945c-4a94-8f99-e6bc2f57f511', 'manage_system_settings', NULL, NOW(), NULL, true, 'Can manage system settings'),
  ('65517b9b-945c-4a94-8f99-e6bc2f57f511', 'manage_api_keys', NULL, NOW(), NULL, true, 'Can manage API keys'),
  ('65517b9b-945c-4a94-8f99-e6bc2f57f511', 'view_audit_logs', NULL, NOW(), NULL, true, 'Can view audit logs'),
  ('65517b9b-945c-4a94-8f99-e6bc2f57f511', 'manage_developers', NULL, NOW(), NULL, true, 'Can manage developers'),
  ('65517b9b-945c-4a94-8f99-e6bc2f57f511', 'view_financial_data', NULL, NOW(), NULL, true, 'Can view financial data'),
  ('65517b9b-945c-4a94-8f99-e6bc2f57f511', 'manage_notifications', NULL, NOW(), NULL, true, 'Can manage notifications')
ON CONFLICT (user_id, privilege) DO UPDATE SET
  is_active = true,
  expires_at = NULL,
  notes = 'Full admin access granted via migration',
  updated_at = NOW();

-- Step 3: Update customer record to unlimited plan
UPDATE public.customers 
SET 
  plan = 'unlimited',
  automation_status = 'active',
  updated_at = NOW()
WHERE user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511';

-- Step 4: Ensure user has access to all API keys
UPDATE public.platform_api_keys 
SET user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511'
WHERE user_id IS NULL;

-- Step 5: Create RLS policies that allow owner access to all admin tables
-- Billing Plans
CREATE POLICY IF NOT EXISTS "Owner can manage billing plans" ON public.billing_plans
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM public.owner_config 
    WHERE owner_user_id = auth.uid()
  )
);

-- Users
CREATE POLICY IF NOT EXISTS "Owner can view all users" ON public.customers
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.owner_config 
    WHERE owner_user_id = auth.uid()
  )
);

CREATE POLICY IF NOT EXISTS "Owner can manage all users" ON public.customers
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM public.owner_config 
    WHERE owner_user_id = auth.uid()
  )
);

-- Tokens Usage
CREATE POLICY IF NOT EXISTS "Owner can view all token usage" ON public.service_usage
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.owner_config 
    WHERE owner_user_id = auth.uid()
  )
);

-- Preview Limits
CREATE POLICY IF NOT EXISTS "Owner can manage all preview limits" ON public.preview_limits
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM public.owner_config 
    WHERE owner_user_id = auth.uid()
  )
);

-- Backup System
CREATE POLICY IF NOT EXISTS "Owner can access backup system" ON public.backup_logs
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM public.owner_config 
    WHERE owner_user_id = auth.uid()
  )
);

-- Email
CREATE POLICY IF NOT EXISTS "Owner can manage email settings" ON public.email_config
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM public.owner_config 
    WHERE owner_user_id = auth.uid()
  )
);

-- Step 6: Verify the fix
DO $$
DECLARE
  owner_count INTEGER;
  privilege_count INTEGER;
  customer_status TEXT;
BEGIN
  -- Count owner_config entries
  SELECT COUNT(*) INTO owner_count
  FROM public.owner_config 
  WHERE owner_user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511';
  
  -- Count active privileges
  SELECT COUNT(*) INTO privilege_count
  FROM public.user_privileges 
  WHERE user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511' 
  AND is_active = true;
  
  -- Get customer status
  SELECT plan INTO customer_status
  FROM public.customers 
  WHERE user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511';
  
  -- Log the results
  RAISE NOTICE 'Admin access fix completed for yacov@ygl.co.il:';
  RAISE NOTICE '- Owner config entries: %', owner_count;
  RAISE NOTICE '- Active privileges: %', privilege_count;
  RAISE NOTICE '- Customer plan: %', customer_status;
  
  IF owner_count > 0 AND privilege_count > 0 THEN
    RAISE NOTICE '✅ Admin access fixed successfully';
  ELSE
    RAISE NOTICE '❌ Admin access fix failed';
  END IF;
END $$; 