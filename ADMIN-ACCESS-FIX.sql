-- 🔧 COMPREHENSIVE ADMIN ACCESS FIX
-- This will grant full admin access to the owner account
-- Run this in Supabase SQL Editor

-- Step 1: Get current user ID (replace with your actual user ID if different)
-- You can find your user ID by running: SELECT auth.uid();

-- Step 2: Add to owner_config table (grants owner-level access)
INSERT INTO public.owner_config (
  owner_user_id,
  system_status,
  global_settings,
  created_at,
  updated_at
) VALUES (
  auth.uid(), -- Uses current authenticated user
  'active',
  '{"admin_access": true, "full_permissions": true}',
  NOW(),
  NOW()
) ON CONFLICT (owner_user_id) DO UPDATE SET
  system_status = 'active',
  global_settings = '{"admin_access": true, "full_permissions": true}',
  updated_at = NOW();

-- Step 3: Grant all user privileges
INSERT INTO public.user_privileges (
  user_id,
  privilege,
  granted_at,
  is_active,
  notes
) VALUES 
  (auth.uid(), 'admin_full_access', NOW(), true, 'Full admin access'),
  (auth.uid(), 'view_all_users', NOW(), true, 'Can view all users'),
  (auth.uid(), 'manage_users', NOW(), true, 'Can manage users'),
  (auth.uid(), 'view_content', NOW(), true, 'Can view all content'),
  (auth.uid(), 'manage_content', NOW(), true, 'Can manage content'),
  (auth.uid(), 'view_analytics', NOW(), true, 'Can view analytics'),
  (auth.uid(), 'manage_system_settings', NOW(), true, 'Can manage settings'),
  (auth.uid(), 'manage_api_keys', NOW(), true, 'Can manage API keys'),
  (auth.uid(), 'view_audit_logs', NOW(), true, 'Can view audit logs'),
  (auth.uid(), 'view_financial_data', NOW(), true, 'Can view financial data'),
  (auth.uid(), 'system_monitor_access', NOW(), true, 'Can access system monitor'),
  (auth.uid(), 'reports_access', NOW(), true, 'Can access reports')
ON CONFLICT (user_id, privilege) DO UPDATE SET
  is_active = true,
  expires_at = NULL,
  notes = 'Full admin access granted',
  updated_at = NOW();

-- Step 4: Update customer record to unlimited plan
UPDATE public.customers 
SET 
  plan = 'unlimited',
  automation_status = 'active',
  updated_at = NOW()
WHERE user_id = auth.uid();

-- Step 5: Ensure RLS policies allow owner access
-- Update any restrictive RLS policies to allow owner_config users

-- Step 6: Verify the fix worked
SELECT 
  '✅ Admin Access Fix Results' as status,
  auth.uid() as your_user_id,
  (SELECT email FROM auth.users WHERE id = auth.uid()) as your_email,
  (SELECT COUNT(*) FROM public.owner_config WHERE owner_user_id = auth.uid()) as owner_config_entries,
  (SELECT COUNT(*) FROM public.user_privileges WHERE user_id = auth.uid() AND is_active = true) as active_privileges,
  (SELECT plan FROM public.customers WHERE user_id = auth.uid()) as customer_plan,
  (SELECT system_status FROM public.owner_config WHERE owner_user_id = auth.uid()) as owner_status;

-- Step 7: Test access to admin tables
SELECT 
  '🔍 Testing Table Access' as test_type,
  (SELECT COUNT(*) FROM public.customers) as customers_count,
  (SELECT COUNT(*) FROM public.youtube_channels) as channels_count,
  (SELECT COUNT(*) FROM public.articles) as articles_count,
  (SELECT COUNT(*) FROM public.owner_config) as owner_configs_count;