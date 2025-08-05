-- 🔧 COMPLETE ADMIN ACCESS FIX FOR yacov@ygl.co.il
-- This will fix ALL admin menu access issues

-- Step 1: Get your user ID and verify it exists
DO $$
DECLARE
    user_uuid UUID;
BEGIN
    -- Get user ID for yacov@ygl.co.il
    SELECT id INTO user_uuid 
    FROM auth.users 
    WHERE email = 'yacov@ygl.co.il';
    
    IF user_uuid IS NULL THEN
        RAISE EXCEPTION 'User yacov@ygl.co.il not found in auth.users';
    END IF;
    
    RAISE NOTICE 'Found user: % with ID: %', 'yacov@ygl.co.il', user_uuid;
    
    -- Step 2: Clean slate - remove any existing owner_config entries
    DELETE FROM public.owner_config WHERE owner_user_id = user_uuid;
    RAISE NOTICE 'Cleaned existing owner_config entries';
    
    -- Step 3: Add fresh owner_config entry (this is what useOwnerAccess checks)
    INSERT INTO public.owner_config (
        owner_user_id,
        system_status,
        global_settings,
        created_at,
        updated_at
    ) VALUES (
        user_uuid,
        'active',
        '{"admin_access": true, "full_permissions": true, "owner": true, "bypass_rls": true}',
        NOW(),
        NOW()
    );
    RAISE NOTICE 'Added fresh owner_config entry';
    
    -- Step 4: Clean and re-add ALL admin privileges
    DELETE FROM public.user_privileges WHERE user_id = user_uuid;
    RAISE NOTICE 'Cleaned existing privileges';
    
    -- Insert ALL possible admin privileges
    INSERT INTO public.user_privileges (user_id, privilege, granted_at, is_active, notes) VALUES
        (user_uuid, 'admin_full_access', NOW(), true, 'Full admin - yacov@ygl.co.il'),
        (user_uuid, 'view_all_users', NOW(), true, 'Full admin - yacov@ygl.co.il'),
        (user_uuid, 'manage_users', NOW(), true, 'Full admin - yacov@ygl.co.il'),
        (user_uuid, 'view_content', NOW(), true, 'Full admin - yacov@ygl.co.il'),
        (user_uuid, 'manage_content', NOW(), true, 'Full admin - yacov@ygl.co.il'),
        (user_uuid, 'view_analytics', NOW(), true, 'Full admin - yacov@ygl.co.il'),
        (user_uuid, 'manage_system_settings', NOW(), true, 'Full admin - yacov@ygl.co.il'),
        (user_uuid, 'manage_api_keys', NOW(), true, 'Full admin - yacov@ygl.co.il'),
        (user_uuid, 'view_audit_logs', NOW(), true, 'Full admin - yacov@ygl.co.il'),
        (user_uuid, 'view_financial_data', NOW(), true, 'Full admin - yacov@ygl.co.il'),
        (user_uuid, 'system_monitor_access', NOW(), true, 'Full admin - yacov@ygl.co.il'),
        (user_uuid, 'reports_access', NOW(), true, 'Full admin - yacov@ygl.co.il'),
        (user_uuid, 'banner_prompt_access', NOW(), true, 'Full admin - yacov@ygl.co.il'),
        (user_uuid, 'billing_management', NOW(), true, 'Full admin - yacov@ygl.co.il'),
        (user_uuid, 'user_management', NOW(), true, 'Full admin - yacov@ygl.co.il'),
        (user_uuid, 'approval_system_access', NOW(), true, 'Full admin - yacov@ygl.co.il'),
        (user_uuid, 'owner_access', NOW(), true, 'Full admin - yacov@ygl.co.il'),
        (user_uuid, 'super_admin', NOW(), true, 'Full admin - yacov@ygl.co.il');
    
    RAISE NOTICE 'Added all admin privileges';
    
    -- Step 5: Update customer record to unlimited
    UPDATE public.customers 
    SET 
        plan = 'unlimited',
        automation_status = 'active',
        updated_at = NOW()
    WHERE user_id = user_uuid;
    RAISE NOTICE 'Updated customer plan to unlimited';
    
END $$;

-- Step 6: Verify the complete fix
SELECT 
    '✅ COMPLETE ADMIN ACCESS VERIFICATION' as status,
    u.email,
    u.id as user_id,
    (SELECT COUNT(*) FROM public.owner_config WHERE owner_user_id = u.id) as owner_config_entries,
    (SELECT system_status FROM public.owner_config WHERE owner_user_id = u.id) as owner_status,
    (SELECT COUNT(*) FROM public.user_privileges WHERE user_id = u.id AND is_active = true) as active_privileges,
    (SELECT plan FROM public.customers WHERE user_id = u.id) as customer_plan
FROM auth.users u
WHERE u.email = 'yacov@ygl.co.il';

-- Step 7: Show all your privileges
SELECT 
    '📋 ALL YOUR ADMIN PRIVILEGES' as section,
    privilege,
    is_active,
    granted_at
FROM public.user_privileges up
JOIN auth.users u ON up.user_id = u.id
WHERE u.email = 'yacov@ygl.co.il'
AND is_active = true
ORDER BY privilege;

-- Step 8: Test critical table access
SELECT 
    '🔍 TABLE ACCESS TEST' as test_type,
    (SELECT COUNT(*) FROM public.customers) as customers_count,
    (SELECT COUNT(*) FROM public.youtube_channels) as channels_count,
    (SELECT COUNT(*) FROM public.articles) as articles_count,
    (SELECT COUNT(*) FROM public.owner_config) as owner_configs_count,
    (SELECT COUNT(*) FROM public.user_privileges) as privileges_count,
    (SELECT COUNT(*) FROM public.billing_plans) as billing_plans_count;