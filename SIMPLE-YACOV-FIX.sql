-- 🚀 SIMPLE ADMIN FIX FOR yacov@ygl.co.il
-- If the complex version doesn't work, try this simpler approach

-- Step 1: Add to owner_config using your specific user ID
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
WHERE email = 'yacov@ygl.co.il'
ON CONFLICT (owner_user_id) DO UPDATE SET
    system_status = 'active',
    global_settings = '{"admin_access": true, "full_permissions": true}',
    updated_at = NOW();

-- Step 2: Grant key admin privileges
INSERT INTO public.user_privileges (user_id, privilege, granted_at, is_active, notes)
SELECT 
    u.id,
    p.privilege,
    NOW(),
    true,
    'Admin access for yacov@ygl.co.il'
FROM auth.users u
CROSS JOIN (
    VALUES 
        ('admin_full_access'),
        ('view_all_users'),
        ('manage_users'),
        ('view_content'),
        ('manage_content'),
        ('view_analytics'),
        ('manage_system_settings'),
        ('manage_api_keys'),
        ('view_audit_logs'),
        ('view_financial_data'),
        ('banner_prompt_access'),
        ('billing_management'),
        ('user_management'),
        ('approval_system_access')
) p(privilege)
WHERE u.email = 'yacov@ygl.co.il'
ON CONFLICT (user_id, privilege) DO UPDATE SET
    is_active = true,
    notes = 'Admin access for yacov@ygl.co.il',
    updated_at = NOW();

-- Step 3: Update customer plan
UPDATE public.customers 
SET 
    plan = 'unlimited',
    automation_status = 'active',
    updated_at = NOW()
FROM auth.users u
WHERE customers.user_id = u.id 
AND u.email = 'yacov@ygl.co.il';

-- Step 4: Verify success
SELECT 
    '✅ SUCCESS!' as result,
    u.email,
    (SELECT COUNT(*) FROM public.owner_config WHERE owner_user_id = u.id) as owner_entries,
    (SELECT COUNT(*) FROM public.user_privileges WHERE user_id = u.id AND is_active = true) as privileges,
    (SELECT plan FROM public.customers WHERE user_id = u.id) as plan
FROM auth.users u
WHERE u.email = 'yacov@ygl.co.il';