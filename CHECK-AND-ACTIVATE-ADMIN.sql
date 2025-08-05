-- 🔍 CHECK CURRENT STATUS AND ACTIVATE ADMIN ACCESS
-- For yacov@ygl.co.il (user ID: 65517b9b-945c-4a94-8f99-e6bc2f57f511)

-- Step 1: Check what you currently have
SELECT 
    '🔍 CURRENT STATUS' as section,
    u.email,
    u.id as user_id,
    (SELECT COUNT(*) FROM public.owner_config WHERE owner_user_id = u.id) as owner_config_entries,
    (SELECT COUNT(*) FROM public.user_privileges WHERE user_id = u.id) as total_privileges,
    (SELECT COUNT(*) FROM public.user_privileges WHERE user_id = u.id AND is_active = true) as active_privileges,
    (SELECT plan FROM public.customers WHERE user_id = u.id) as customer_plan
FROM auth.users u
WHERE u.email = 'yacov@ygl.co.il';

-- Step 2: Show your current privileges
SELECT 
    '📋 YOUR CURRENT PRIVILEGES' as section,
    privilege,
    is_active,
    granted_at,
    notes
FROM public.user_privileges up
JOIN auth.users u ON up.user_id = u.id
WHERE u.email = 'yacov@ygl.co.il'
ORDER BY privilege;

-- Step 3: Activate ALL your existing privileges (in case some are inactive)
UPDATE public.user_privileges 
SET 
    is_active = true,
    expires_at = NULL,
    updated_at = NOW(),
    notes = 'Activated admin access for yacov@ygl.co.il'
WHERE user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511';

-- Step 4: Ensure you're in owner_config (if not already)
INSERT INTO public.owner_config (
    owner_user_id,
    system_status,
    global_settings,
    created_at,
    updated_at
) VALUES (
    '65517b9b-945c-4a94-8f99-e6bc2f57f511',
    'active',
    '{"admin_access": true, "full_permissions": true}',
    NOW(),
    NOW()
) ON CONFLICT (owner_user_id) DO UPDATE SET
    system_status = 'active',
    global_settings = '{"admin_access": true, "full_permissions": true}',
    updated_at = NOW();

-- Step 5: Update customer plan to unlimited
UPDATE public.customers 
SET 
    plan = 'unlimited',
    automation_status = 'active',
    updated_at = NOW()
WHERE user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511';

-- Step 6: Final verification
SELECT 
    '✅ FINAL STATUS' as section,
    u.email,
    u.id as user_id,
    (SELECT COUNT(*) FROM public.owner_config WHERE owner_user_id = u.id) as owner_config_entries,
    (SELECT COUNT(*) FROM public.user_privileges WHERE user_id = u.id AND is_active = true) as active_privileges,
    (SELECT plan FROM public.customers WHERE user_id = u.id) as customer_plan,
    (SELECT system_status FROM public.owner_config WHERE owner_user_id = u.id) as owner_status
FROM auth.users u
WHERE u.email = 'yacov@ygl.co.il';

-- Step 7: Show activated privileges
SELECT 
    '🎉 ACTIVATED PRIVILEGES' as section,
    privilege,
    is_active,
    notes
FROM public.user_privileges up
JOIN auth.users u ON up.user_id = u.id
WHERE u.email = 'yacov@ygl.co.il'
AND is_active = true
ORDER BY privilege;