-- 🚀 QUICK ADMIN ACCESS FIX
-- Run this in Supabase SQL Editor while logged in as your user

-- This will grant you full admin access immediately
-- Make sure you're logged into Supabase with your admin account first

-- Step 1: Add yourself to owner_config (this grants owner-level access)
INSERT INTO public.owner_config (
  owner_user_id,
  system_status,
  global_settings,
  created_at,
  updated_at
) VALUES (
  auth.uid(), -- Your current user ID
  'active',
  '{"admin_access": true, "full_permissions": true}',
  NOW(),
  NOW()
) ON CONFLICT (owner_user_id) DO UPDATE SET
  system_status = 'active',
  global_settings = '{"admin_access": true, "full_permissions": true}',
  updated_at = NOW();

-- Step 2: Grant admin privileges
INSERT INTO public.user_privileges (
  user_id,
  privilege,
  granted_at,
  is_active,
  notes
) VALUES 
  (auth.uid(), 'admin_full_access', NOW(), true, 'Owner access'),
  (auth.uid(), 'view_all_users', NOW(), true, 'Owner access'),
  (auth.uid(), 'manage_users', NOW(), true, 'Owner access'),
  (auth.uid(), 'view_content', NOW(), true, 'Owner access'),
  (auth.uid(), 'manage_content', NOW(), true, 'Owner access'),
  (auth.uid(), 'view_analytics', NOW(), true, 'Owner access'),
  (auth.uid(), 'manage_system_settings', NOW(), true, 'Owner access'),
  (auth.uid(), 'manage_api_keys', NOW(), true, 'Owner access'),
  (auth.uid(), 'view_audit_logs', NOW(), true, 'Owner access'),
  (auth.uid(), 'view_financial_data', NOW(), true, 'Owner access')
ON CONFLICT (user_id, privilege) DO UPDATE SET
  is_active = true,
  expires_at = NULL,
  notes = 'Owner access',
  updated_at = NOW();

-- Step 3: Update your customer plan
UPDATE public.customers 
SET 
  plan = 'unlimited',
  automation_status = 'active',
  updated_at = NOW()
WHERE user_id = auth.uid();

-- Step 4: Verify it worked
SELECT 
  '✅ SUCCESS - Admin Access Granted!' as result,
  auth.uid() as your_user_id,
  (SELECT email FROM auth.users WHERE id = auth.uid()) as your_email,
  (SELECT COUNT(*) FROM public.owner_config WHERE owner_user_id = auth.uid()) as owner_entries,
  (SELECT COUNT(*) FROM public.user_privileges WHERE user_id = auth.uid() AND is_active = true) as privileges_count,
  (SELECT plan FROM public.customers WHERE user_id = auth.uid()) as plan;