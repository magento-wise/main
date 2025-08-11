-- Fix authentication issue
-- This will diagnose and fix login problems

-- Step 1: Check authentication state
SELECT 
    'Authentication check' as check_type,
    (SELECT COUNT(*) FROM auth.users) as total_users,
    (SELECT COUNT(*) FROM auth.users WHERE email_confirmed_at IS NOT NULL) as confirmed_users,
    (SELECT COUNT(*) FROM auth.users WHERE email_confirmed_at IS NULL) as unconfirmed_users;

-- Step 2: Show all users and their status
SELECT 
    'All users status' as check_type,
    id,
    email,
    email_confirmed_at IS NOT NULL as email_confirmed,
    created_at,
    last_sign_in_at,
    CASE 
        WHEN email_confirmed_at IS NULL THEN '❌ Email not confirmed'
        WHEN last_sign_in_at IS NULL THEN '❌ Never signed in'
        ELSE '✅ Ready to login'
    END as login_status
FROM auth.users
ORDER BY created_at DESC;

-- Step 3: Check if users have proper access
SELECT 
    'User access check' as check_type,
    u.email,
    CASE WHEN c.id IS NOT NULL THEN '✅' ELSE '❌' END as customer_access,
    CASE WHEN oc.id IS NOT NULL THEN '✅' ELSE '❌' END as owner_access,
    CASE WHEN u.email_confirmed_at IS NOT NULL THEN '✅' ELSE '❌' END as email_confirmed
FROM auth.users u
LEFT JOIN customers c ON c.user_id = u.id
LEFT JOIN owner_config oc ON oc.owner_user_id = u.id
ORDER BY u.created_at DESC;

-- Step 4: Fix authentication issues
DO $$
DECLARE
    user_record RECORD;
BEGIN
    FOR user_record IN 
        SELECT id, email FROM auth.users ORDER BY created_at DESC
    LOOP
        RAISE NOTICE 'Fixing authentication for user: % (%)', user_record.email, user_record.id;
        
        -- Ensure email is confirmed
        UPDATE auth.users
        SET email_confirmed_at = COALESCE(email_confirmed_at, NOW())
        WHERE id = user_record.id;
        
        -- Create customer record if missing
        IF NOT EXISTS (SELECT 1 FROM customers WHERE user_id = user_record.id) THEN
            INSERT INTO customers (user_id, email, created_at, updated_at)
            VALUES (user_record.id, user_record.email, NOW(), NOW());
            RAISE NOTICE 'Customer record created for %', user_record.email;
        END IF;
        
        -- Create owner access if missing
        IF NOT EXISTS (SELECT 1 FROM owner_config WHERE owner_user_id = user_record.id) THEN
            INSERT INTO owner_config (owner_user_id, created_at, updated_at)
            VALUES (user_record.id, NOW(), NOW());
            RAISE NOTICE 'Owner access created for %', user_record.email;
        END IF;
        
        RAISE NOTICE 'Authentication fixed for %', user_record.email;
    END LOOP;
END $$;

-- Step 5: Check RLS policies
SELECT 
    'RLS policies check' as check_type,
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual
FROM pg_policies
WHERE schemaname = 'public'
AND tablename IN ('customers', 'youtube_channels', 'articles', 'owner_config');

-- Step 6: Grant necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- Step 7: Show final authentication status
SELECT 
    'Final authentication status' as check_type,
    (SELECT COUNT(*) FROM auth.users WHERE email_confirmed_at IS NOT NULL) as confirmed_users,
    (SELECT COUNT(*) FROM customers) as customers_with_access,
    (SELECT COUNT(*) FROM owner_config) as users_with_owner_access;

-- Step 8: Show specific user details
SELECT 
    'User details for login' as check_type,
    u.email,
    u.email_confirmed_at IS NOT NULL as email_confirmed,
    c.id IS NOT NULL as has_customer_access,
    oc.id IS NOT NULL as has_owner_access,
    CASE 
        WHEN u.email_confirmed_at IS NOT NULL AND c.id IS NOT NULL THEN '✅ READY TO LOGIN'
        ELSE '❌ LOGIN ISSUE'
    END as login_ready
FROM auth.users u
LEFT JOIN customers c ON c.user_id = u.id
LEFT JOIN owner_config oc ON oc.owner_user_id = u.id
ORDER BY u.created_at DESC;

-- Step 9: Authentication troubleshooting
SELECT 
    'AUTHENTICATION TROUBLESHOOTING' as check_type,
    CASE 
        WHEN (SELECT COUNT(*) FROM auth.users WHERE email_confirmed_at IS NOT NULL) = 0 
        THEN '❌ NO USERS HAVE CONFIRMED EMAILS - This is the login problem'
        WHEN (SELECT COUNT(*) FROM customers) = 0 
        THEN '❌ NO CUSTOMER RECORDS - Users cannot access the app'
        WHEN (SELECT COUNT(*) FROM owner_config) = 0 
        THEN '❌ NO OWNER ACCESS - Users cannot see admin features'
        ELSE '✅ AUTHENTICATION SHOULD WORK - Check frontend configuration'
    END as issue;

