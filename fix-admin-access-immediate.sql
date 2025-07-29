-- IMMEDIATE FIX: Grant Full Admin Access to yacov@ygl.co.il
-- Run this in Supabase Dashboard SQL Editor

-- Step 1: Add user to owner_config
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

-- Step 2: Grant all privileges
INSERT INTO public.user_privileges (
  user_id,
  privilege,
  granted_at,
  is_active,
  notes
) VALUES 
  ('65517b9b-945c-4a94-8f99-e6bc2f57f511', 'admin_full_access', NOW(), true, 'Full admin access'),
  ('65517b9b-945c-4a94-8f99-e6bc2f57f511', 'view_all_users', NOW(), true, 'Can view all users'),
  ('65517b9b-945c-4a94-8f99-e6bc2f57f511', 'manage_users', NOW(), true, 'Can manage users'),
  ('65517b9b-945c-4a94-8f99-e6bc2f57f511', 'view_content', NOW(), true, 'Can view all content'),
  ('65517b9b-945c-4a94-8f99-e6bc2f57f511', 'manage_content', NOW(), true, 'Can manage content'),
  ('65517b9b-945c-4a94-8f99-e6bc2f57f511', 'view_analytics', NOW(), true, 'Can view analytics'),
  ('65517b9b-945c-4a94-8f99-e6bc2f57f511', 'manage_system_settings', NOW(), true, 'Can manage settings'),
  ('65517b9b-945c-4a94-8f99-e6bc2f57f511', 'manage_api_keys', NOW(), true, 'Can manage API keys'),
  ('65517b9b-945c-4a94-8f99-e6bc2f57f511', 'view_audit_logs', NOW(), true, 'Can view audit logs'),
  ('65517b9b-945c-4a94-8f99-e6bc2f57f511', 'view_financial_data', NOW(), true, 'Can view financial data')
ON CONFLICT (user_id, privilege) DO UPDATE SET
  is_active = true,
  expires_at = NULL,
  notes = 'Full admin access granted',
  updated_at = NOW();

-- Step 3: Update customer to unlimited plan
UPDATE public.customers 
SET 
  plan = 'unlimited',
  automation_status = 'active',
  updated_at = NOW()
WHERE user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511';

-- Step 4: Verify the fix
SELECT 
  'Admin Access Fix Results' as status,
  (SELECT COUNT(*) FROM public.owner_config WHERE owner_user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511') as owner_config_entries,
  (SELECT COUNT(*) FROM public.user_privileges WHERE user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511' AND is_active = true) as active_privileges,
  (SELECT plan FROM public.customers WHERE user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511') as customer_plan; 