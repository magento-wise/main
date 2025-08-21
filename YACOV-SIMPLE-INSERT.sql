-- 🚀 SIMPLE ADMIN ACCESS FIX FOR yacov@ygl.co.il
-- No conflict handling - just direct inserts

-- Step 1: Get your user ID first
SELECT 
    'Your User Info' as info,
    id as user_id,
    email
FROM auth.users 
WHERE email = 'yacov@ygl.co.il';

-- Step 2: Delete any existing owner_config entry (if exists)
DELETE FROM public.owner_config 
WHERE owner_user_id IN (
    SELECT id FROM auth.users WHERE email = 'yacov@ygl.co.il'
);

-- Step 3: Insert fresh owner_config entry
INSERT INTO public.owner_config (
    owner_user_id,
    system_status,
    global_settings,
    created_at,
    updated_at
) 
SELECT 
    id,
    'active',
    '{"admin_access": true, "full_permissions": true}',
    NOW(),
    NOW()
FROM auth.users 
WHERE email = 'yacov@ygl.co.il';

-- Step 4: Delete existing privileges (clean slate)
DELETE FROM public.user_privileges 
WHERE user_id IN (
    SELECT id FROM auth.users WHERE email = 'yacov@ygl.co.il'
);

-- Step 5: Insert admin privileges
INSERT INTO public.user_privileges (user_id, privilege, granted_at, is_active, notes)
SELECT 
    u.id,
    'admin_full_access',
    NOW(),
    true,
    'Full admin for yacov@ygl.co.il'
FROM auth.users u
WHERE u.email = 'yacov@ygl.co.il';

INSERT INTO public.user_privileges (user_id, privilege, granted_at, is_active, notes)
SELECT 
    u.id,
    'view_all_users',
    NOW(),
    true,
    'Full admin for yacov@ygl.co.il'
FROM auth.users u
WHERE u.email = 'yacov@ygl.co.il';

INSERT INTO public.user_privileges (user_id, privilege, granted_at, is_active, notes)
SELECT 
    u.id,
    'manage_users',
    NOW(),
    true,
    'Full admin for yacov@ygl.co.il'
FROM auth.users u
WHERE u.email = 'yacov@ygl.co.il';

INSERT INTO public.user_privileges (user_id, privilege, granted_at, is_active, notes)
SELECT 
    u.id,
    'banner_prompt_access',
    NOW(),
    true,
    'Full admin for yacov@ygl.co.il'
FROM auth.users u
WHERE u.email = 'yacov@ygl.co.il';

INSERT INTO public.user_privileges (user_id, privilege, granted_at, is_active, notes)
SELECT 
    u.id,
    'billing_management',
    NOW(),
    true,
    'Full admin for yacov@ygl.co.il'
FROM auth.users u
WHERE u.email = 'yacov@ygl.co.il';

INSERT INTO public.user_privileges (user_id, privilege, granted_at, is_active, notes)
SELECT 
    u.id,
    'approval_system_access',
    NOW(),
    true,
    'Full admin for yacov@ygl.co.il'
FROM auth.users u
WHERE u.email = 'yacov@ygl.co.il';

-- Step 6: Update customer plan
UPDATE public.customers 
SET 
    plan = 'unlimited',
    automation_status = 'active',
    updated_at = NOW()
WHERE user_id IN (
    SELECT id FROM auth.users WHERE email = 'yacov@ygl.co.il'
);

-- Step 7: Verify everything worked
SELECT 
    '✅ ADMIN ACCESS GRANTED!' as result,
    u.email,
    u.id as user_id,
    (SELECT COUNT(*) FROM public.owner_config WHERE owner_user_id = u.id) as owner_config_count,
    (SELECT COUNT(*) FROM public.user_privileges WHERE user_id = u.id AND is_active = true) as privileges_count,
    (SELECT plan FROM public.customers WHERE user_id = u.id) as customer_plan
FROM auth.users u
WHERE u.email = 'yacov@ygl.co.il';

-- Step 8: Show all your privileges
SELECT 
    '📋 YOUR PRIVILEGES' as section,
    privilege,
    is_active,
    granted_at
FROM public.user_privileges up
JOIN auth.users u ON up.user_id = u.id
WHERE u.email = 'yacov@ygl.co.il'
ORDER BY privilege;