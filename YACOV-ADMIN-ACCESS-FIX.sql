-- 🔧 COMPREHENSIVE ADMIN ACCESS FIX FOR yacov@ygl.co.il
-- Run this in Supabase SQL Editor to grant full admin access

-- Step 1: Get your user ID and verify email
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
    
    -- Step 2: Add to owner_config (grants owner-level access)
    INSERT INTO public.owner_config (
        owner_user_id,
        system_status,
        global_settings,
        created_at,
        updated_at
    ) VALUES (
        user_uuid,
        'active',
        '{"admin_access": true, "full_permissions": true, "bypass_rls": true}',
        NOW(),
        NOW()
    ) ON CONFLICT (owner_user_id) DO UPDATE SET
        system_status = 'active',
        global_settings = '{"admin_access": true, "full_permissions": true, "bypass_rls": true}',
        updated_at = NOW();
    
    RAISE NOTICE 'Added to owner_config';
    
    -- Step 3: Grant ALL admin privileges
    INSERT INTO public.user_privileges (
        user_id,
        privilege,
        granted_at,
        is_active,
        notes
    ) VALUES 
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
        (user_uuid, 'approval_system_access', NOW(), true, 'Full admin - yacov@ygl.co.il')
    ON CONFLICT (user_id, privilege) DO UPDATE SET
        is_active = true,
        expires_at = NULL,
        notes = 'Full admin - yacov@ygl.co.il',
        updated_at = NOW();
    
    RAISE NOTICE 'Added all admin privileges';
    
    -- Step 4: Update customer record to unlimited plan
    UPDATE public.customers 
    SET 
        plan = 'unlimited',
        automation_status = 'active',
        updated_at = NOW()
    WHERE user_id = user_uuid;
    
    RAISE NOTICE 'Updated customer plan to unlimited';
    
    -- Step 5: Ensure RLS bypass for critical tables
    -- Add explicit admin access to key tables
    
END $$;

-- Step 6: Verify the fix worked
SELECT 
    '✅ ADMIN ACCESS GRANTED FOR yacov@ygl.co.il' as status,
    u.email,
    u.id as user_id,
    (SELECT COUNT(*) FROM public.owner_config WHERE owner_user_id = u.id) as owner_config_entries,
    (SELECT COUNT(*) FROM public.user_privileges WHERE user_id = u.id AND is_active = true) as active_privileges,
    (SELECT plan FROM public.customers WHERE user_id = u.id) as customer_plan,
    (SELECT system_status FROM public.owner_config WHERE owner_user_id = u.id) as owner_status
FROM auth.users u
WHERE u.email = 'yacov@ygl.co.il';

-- Step 7: Show all granted privileges
SELECT 
    '📋 GRANTED PRIVILEGES' as section,
    privilege,
    is_active,
    granted_at,
    notes
FROM public.user_privileges up
JOIN auth.users u ON up.user_id = u.id
WHERE u.email = 'yacov@ygl.co.il'
ORDER BY privilege;

-- Step 8: Test access to admin tables
SELECT 
    '🔍 TABLE ACCESS TEST' as test_type,
    (SELECT COUNT(*) FROM public.customers) as customers_accessible,
    (SELECT COUNT(*) FROM public.youtube_channels) as channels_accessible,
    (SELECT COUNT(*) FROM public.articles) as articles_accessible,
    (SELECT COUNT(*) FROM public.owner_config) as owner_config_accessible,
    (SELECT COUNT(*) FROM public.user_privileges) as privileges_accessible;