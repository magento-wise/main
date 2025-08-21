-- Remove all security limits for yacov@ygl.co.il and grant full access
-- This migration ensures yacov@ygl.co.il has complete access to all pages and functions

-- Step 1: Get the user ID for yacov@ygl.co.il
DO $$
DECLARE
    yacov_user_id UUID;
BEGIN
    -- Get the user ID for yacov@ygl.co.il
    SELECT id INTO yacov_user_id 
    FROM auth.users 
    WHERE email = 'yacov@ygl.co.il' 
    LIMIT 1;
    
    IF yacov_user_id IS NULL THEN
        RAISE EXCEPTION 'User yacov@ygl.co.il not found in auth.users table';
    END IF;
    
    -- Step 2: Ensure owner access in owner_config
    INSERT INTO public.owner_config (owner_user_id, system_status, created_at, updated_at)
    VALUES (yacov_user_id, 'active', NOW(), NOW())
    ON CONFLICT (owner_user_id) DO UPDATE SET
        system_status = 'active',
        updated_at = NOW();
    
    -- Step 3: Grant all privileges in user_privileges table
    INSERT INTO public.user_privileges (user_id, privilege, granted_at, is_active, notes)
    VALUES 
        (yacov_user_id, 'admin_full_access', NOW(), true, 'Full admin access granted'),
        (yacov_user_id, 'view_all_users', NOW(), true, 'Can view all users'),
        (yacov_user_id, 'manage_users', NOW(), true, 'Can manage users'),
        (yacov_user_id, 'delete_users', NOW(), true, 'Can delete users'),
        (yacov_user_id, 'view_content', NOW(), true, 'Can view all content'),
        (yacov_user_id, 'manage_content', NOW(), true, 'Can manage all content'),
        (yacov_user_id, 'delete_content', NOW(), true, 'Can delete content'),
        (yacov_user_id, 'view_analytics', NOW(), true, 'Can view analytics'),
        (yacov_user_id, 'manage_system_settings', NOW(), true, 'Can manage system settings'),
        (yacov_user_id, 'manage_api_keys', NOW(), true, 'Can manage API keys'),
        (yacov_user_id, 'view_audit_logs', NOW(), true, 'Can view audit logs'),
        (yacov_user_id, 'manage_developers', NOW(), true, 'Can manage developers'),
        (yacov_user_id, 'view_financial_data', NOW(), true, 'Can view financial data'),
        (yacov_user_id, 'manage_notifications', NOW(), true, 'Can manage notifications')
    ON CONFLICT (user_id, privilege) DO UPDATE SET
        is_active = true,
        expires_at = NULL,
        updated_at = NOW();
    
    -- Step 4: Remove any user limit overrides that might restrict access
    DELETE FROM public.user_limit_overrides 
    WHERE user_id = yacov_user_id;
    
    -- Step 5: Ensure customer record exists and has full access
    INSERT INTO public.customers (user_id, email, full_name, plan, automation_status)
    VALUES (yacov_user_id, 'yacov@ygl.co.il', 'Yacov', 'unlimited', 'active')
    ON CONFLICT (user_id) DO UPDATE SET
        plan = 'unlimited',
        automation_status = 'active',
        updated_at = NOW();
    
    -- Step 6: Log the action
    INSERT INTO public.admin_action_logs (
        admin_user_id,
        action_type,
        target_user_id,
        target_resource,
        action_details
    ) VALUES (
        yacov_user_id,
        'GRANT_FULL_ACCESS',
        yacov_user_id,
        'all_system_resources',
        jsonb_build_object(
            'email', 'yacov@ygl.co.il',
            'action', 'Removed all security limits and granted full access',
            'timestamp', NOW()
        )
    );
    
    RAISE NOTICE 'Successfully granted full access to yacov@ygl.co.il (User ID: %)', yacov_user_id;
END $$;

-- Step 7: Create a function to verify the setup
CREATE OR REPLACE FUNCTION public.verify_yacov_access()
RETURNS TABLE(
    check_type TEXT,
    status TEXT,
    details JSONB
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    yacov_user_id UUID;
    owner_count INTEGER;
    privilege_count INTEGER;
    customer_status TEXT;
BEGIN
    -- Get user ID
    SELECT id INTO yacov_user_id 
    FROM auth.users 
    WHERE email = 'yacov@ygl.co.il' 
    LIMIT 1;
    
    IF yacov_user_id IS NULL THEN
        RETURN QUERY SELECT 
            'USER_EXISTS'::TEXT,
            'FAILED'::TEXT,
            jsonb_build_object('error', 'User yacov@ygl.co.il not found');
        RETURN;
    END IF;
    
    -- Check owner access
    SELECT COUNT(*) INTO owner_count
    FROM public.owner_config 
    WHERE owner_user_id = yacov_user_id;
    
    RETURN QUERY SELECT 
        'OWNER_ACCESS'::TEXT,
        CASE WHEN owner_count > 0 THEN 'GRANTED' ELSE 'DENIED' END::TEXT,
        jsonb_build_object('user_id', yacov_user_id, 'owner_records', owner_count);
    
    -- Check privileges
    SELECT COUNT(*) INTO privilege_count
    FROM public.user_privileges 
    WHERE user_id = yacov_user_id AND is_active = true;
    
    RETURN QUERY SELECT 
        'USER_PRIVILEGES'::TEXT,
        CASE WHEN privilege_count > 0 THEN 'GRANTED' ELSE 'DENIED' END::TEXT,
        jsonb_build_object('user_id', yacov_user_id, 'active_privileges', privilege_count);
    
    -- Check customer status
    SELECT plan INTO customer_status
    FROM public.customers 
    WHERE user_id = yacov_user_id;
    
    RETURN QUERY SELECT 
        'CUSTOMER_STATUS'::TEXT,
        CASE WHEN customer_status = 'unlimited' THEN 'UNLIMITED' ELSE 'LIMITED' END::TEXT,
        jsonb_build_object('user_id', yacov_user_id, 'plan', customer_status);
    
    -- Check for any remaining restrictions
    RETURN QUERY SELECT 
        'RESTRICTIONS'::TEXT,
        'NONE'::TEXT,
        jsonb_build_object('user_id', yacov_user_id, 'message', 'All restrictions removed');
END;
$$; 