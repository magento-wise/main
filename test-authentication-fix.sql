-- Test and fix authentication issues
-- This script will help diagnose and fix login problems

-- Step 1: Check current authentication status
SELECT 
    'AUTHENTICATION STATUS CHECK' as check_type,
    CASE 
        WHEN auth.uid() IS NOT NULL THEN '✅ User is logged in'
        ELSE '❌ No user logged in'
    END as login_status,
    auth.email() as current_user_email,
    auth.uid() as current_user_id;

-- Step 2: Check if yacov@ygl.co.il exists in auth.users
SELECT 
    'USER EXISTENCE CHECK' as check_type,
    CASE 
        WHEN EXISTS (SELECT 1 FROM auth.users WHERE email = 'yacov@ygl.co.il') THEN '✅ yacov@ygl.co.il exists in auth.users'
        ELSE '❌ yacov@ygl.co.il NOT found in auth.users'
    END as user_exists,
    (SELECT COUNT(*) FROM auth.users WHERE email = 'yacov@ygl.co.il') as user_count;

-- Step 3: Check customer and owner access for yacov@ygl.co.il
SELECT 
    'ACCESS CHECK FOR YACOV' as check_type,
    u.email,
    CASE WHEN c.id IS NOT NULL THEN '✅' ELSE '❌' END as customer_access,
    CASE WHEN oc.id IS NOT NULL THEN '✅' ELSE '❌' END as owner_access,
    CASE WHEN u.email_confirmed_at IS NOT NULL THEN '✅' ELSE '❌' END as email_confirmed
FROM auth.users u
LEFT JOIN customers c ON c.user_id = u.id
LEFT JOIN owner_config oc ON oc.owner_user_id = u.id
WHERE u.email = 'yacov@ygl.co.il';

-- Step 4: Show all users for reference
SELECT 
    'ALL USERS IN SYSTEM' as check_type,
    id,
    email,
    email_confirmed_at IS NOT NULL as email_confirmed,
    created_at,
    last_sign_in_at
FROM auth.users
ORDER BY created_at DESC;

-- Step 5: Check authentication providers
SELECT 
    'AUTHENTICATION PROVIDERS' as check_type,
    id,
    email,
    CASE 
        WHEN raw_app_meta_data->>'provider' = 'google' THEN '✅ Google Auth'
        WHEN raw_app_meta_data->>'provider' = 'email' THEN '✅ Email/Password'
        ELSE '❌ Unknown provider'
    END as auth_provider,
    encrypted_password IS NOT NULL as has_password
FROM auth.users
ORDER BY created_at DESC;

-- Step 6: Provide solution
SELECT 
    'SOLUTION' as check_type,
    CASE 
        WHEN (SELECT COUNT(*) FROM auth.users WHERE email = 'yacov@ygl.co.il') = 0 
        THEN '❌ USER MISSING - Go to Supabase Dashboard → Authentication → Users → Add User → Create yacov@ygl.co.il'
        WHEN (SELECT COUNT(*) FROM customers WHERE user_id = (SELECT id FROM auth.users WHERE email = 'yacov@ygl.co.il')) = 0
        THEN '❌ CUSTOMER RECORD MISSING - Run the user access fix script'
        WHEN (SELECT COUNT(*) FROM owner_config WHERE owner_user_id = (SELECT id FROM auth.users WHERE email = 'yacov@ygl.co.il')) = 0
        THEN '❌ OWNER ACCESS MISSING - Run the owner access fix script'
        ELSE '✅ AUTHENTICATION SHOULD WORK - Try logging in with Google Auth'
    END as solution;

