-- Check authentication only - no data insertion
-- This will help us understand why users can't log in

-- Step 1: Check what users exist
SELECT 
    'Users in auth.users' as check_type,
    id,
    email,
    email_confirmed_at IS NOT NULL as email_confirmed,
    created_at,
    last_sign_in_at,
    CASE 
        WHEN encrypted_password IS NULL OR encrypted_password = '' THEN '❌ NO PASSWORD SET'
        ELSE '✅ Password exists'
    END as password_status
FROM auth.users
ORDER BY created_at DESC;

-- Step 2: Check authentication providers
SELECT 
    'Authentication providers' as check_type,
    id,
    email,
    CASE 
        WHEN raw_app_meta_data->>'provider' = 'google' THEN '✅ Google Auth'
        WHEN raw_app_meta_data->>'provider' = 'email' THEN '✅ Email/Password'
        ELSE '❌ Unknown provider'
    END as auth_provider,
    raw_app_meta_data->>'provider' as provider_details
FROM auth.users
ORDER BY created_at DESC;

-- Step 3: Check if users have proper access
SELECT 
    'User access summary' as check_type,
    u.email,
    CASE WHEN c.id IS NOT NULL THEN '✅' ELSE '❌' END as customer_access,
    CASE WHEN oc.id IS NOT NULL THEN '✅' ELSE '❌' END as owner_access,
    CASE WHEN u.email_confirmed_at IS NOT NULL THEN '✅' ELSE '❌' END as email_confirmed
FROM auth.users u
LEFT JOIN customers c ON c.user_id = u.id
LEFT JOIN owner_config oc ON oc.owner_user_id = u.id
ORDER BY u.created_at DESC;

-- Step 4: Show authentication troubleshooting
SELECT 
    'AUTHENTICATION ISSUE DIAGNOSIS' as check_type,
    CASE 
        WHEN (SELECT COUNT(*) FROM auth.users WHERE encrypted_password IS NULL OR encrypted_password = '') > 0 
        THEN '❌ USERS HAVE NO PASSWORDS - Need to reset passwords or use Google Auth'
        WHEN (SELECT COUNT(*) FROM auth.users WHERE email_confirmed_at IS NULL) > 0 
        THEN '❌ USERS HAVE UNCONFIRMED EMAILS - Need to confirm emails'
        WHEN (SELECT COUNT(*) FROM customers) = 0 
        THEN '❌ NO CUSTOMER RECORDS - Users cannot access the app'
        ELSE '✅ AUTHENTICATION DATA LOOKS OK - Check frontend configuration'
    END as diagnosis;

-- Step 5: Show solution
SELECT 
    'SOLUTION' as check_type,
    CASE 
        WHEN (SELECT COUNT(*) FROM auth.users WHERE encrypted_password IS NULL OR encrypted_password = '') > 0 
        THEN 'Go to Supabase Dashboard → Authentication → Users → Reset Password for each user'
        WHEN (SELECT COUNT(*) FROM auth.users WHERE email_confirmed_at IS NULL) > 0 
        THEN 'Go to Supabase Dashboard → Authentication → Users → Confirm Email for each user'
        WHEN (SELECT COUNT(*) FROM customers) = 0 
        THEN 'Run the data restoration script to create customer records'
        ELSE 'Try logging in with Google Auth instead of email/password'
    END as solution;

