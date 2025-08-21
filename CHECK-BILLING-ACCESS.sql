-- 🔍 CHECK BILLING PLANS ACCESS FOR yacov@ygl.co.il
-- Run this to verify your access permissions

-- Step 1: Check your current owner status
SELECT 
    '🔍 OWNER STATUS CHECK' as section,
    u.email,
    u.id as user_id,
    (SELECT COUNT(*) FROM public.owner_config WHERE owner_user_id = u.id) as owner_config_entries,
    (SELECT system_status FROM public.owner_config WHERE owner_user_id = u.id LIMIT 1) as owner_status,
    (SELECT global_settings FROM public.owner_config WHERE owner_user_id = u.id LIMIT 1) as owner_settings
FROM auth.users u
WHERE u.email = 'yacov@ygl.co.il';

-- Step 2: Check your privileges
SELECT 
    '📋 YOUR CURRENT PRIVILEGES' as section,
    privilege,
    is_active,
    granted_at,
    expires_at,
    notes
FROM public.user_privileges up
JOIN auth.users u ON up.user_id = u.id
WHERE u.email = 'yacov@ygl.co.il'
ORDER BY privilege;

-- Step 3: Check if billing_plans table exists and is accessible
SELECT 
    '💳 BILLING PLANS TABLE ACCESS' as section,
    COUNT(*) as total_plans,
    COUNT(CASE WHEN active = true THEN 1 END) as active_plans
FROM public.billing_plans;

-- Step 4: Add specific billing management privilege if missing
INSERT INTO public.user_privileges (
    user_id,
    privilege,
    granted_at,
    is_active,
    notes
)
SELECT 
    u.id,
    'billing_management',
    NOW(),
    true,
    'Billing plans access for yacov@ygl.co.il'
FROM auth.users u
WHERE u.email = 'yacov@ygl.co.il'
ON CONFLICT (user_id, privilege) DO UPDATE SET
    is_active = true,
    notes = 'Billing plans access for yacov@ygl.co.il',
    updated_at = NOW();

-- Step 5: Ensure owner_config is properly set
UPDATE public.owner_config 
SET 
    system_status = 'active',
    global_settings = '{"admin_access": true, "full_permissions": true, "billing_access": true}',
    updated_at = NOW()
WHERE owner_user_id IN (
    SELECT id FROM auth.users WHERE email = 'yacov@ygl.co.il'
);

-- Step 6: Final verification
SELECT 
    '✅ FINAL BILLING ACCESS STATUS' as result,
    u.email,
    (SELECT COUNT(*) FROM public.owner_config WHERE owner_user_id = u.id AND system_status = 'active') as active_owner_status,
    (SELECT COUNT(*) FROM public.user_privileges WHERE user_id = u.id AND privilege = 'billing_management' AND is_active = true) as billing_privilege_active,
    (SELECT COUNT(*) FROM public.user_privileges WHERE user_id = u.id AND is_active = true) as total_active_privileges
FROM auth.users u
WHERE u.email = 'yacov@ygl.co.il';