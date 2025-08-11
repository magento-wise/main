-- Check Google OAuth configuration in production
-- This will help identify if Google OAuth is properly set up

-- Check if Google OAuth is enabled in production
SELECT 
    'GOOGLE OAUTH STATUS' as check_type,
    'Checking if Google OAuth is enabled in production...' as status;

-- Check recent successful Google OAuth logins
SELECT 
    'RECENT GOOGLE LOGINS' as check_type,
    email,
    raw_app_meta_data->>'provider' as provider,
    last_sign_in_at,
    CASE 
        WHEN raw_app_meta_data->>'provider' = 'google' THEN '✅ Google OAuth'
        WHEN raw_app_meta_data->>'provider' = 'email' THEN '📧 Email/Password'
        ELSE '❓ Unknown'
    END as auth_method
FROM auth.users 
WHERE raw_app_meta_data->>'provider' = 'google'
ORDER BY last_sign_in_at DESC;

-- Check if yacov@ygl.co.il has ever used Google OAuth
SELECT 
    'YACOV GOOGLE OAUTH STATUS' as check_type,
    email,
    CASE 
        WHEN raw_app_meta_data->>'provider' = 'google' THEN '✅ Has used Google OAuth'
        WHEN raw_app_meta_data->>'provider' = 'email' THEN '📧 Uses Email/Password'
        ELSE '❓ No provider info'
    END as provider_status,
    last_sign_in_at,
    created_at
FROM auth.users 
WHERE email = 'yacov@ygl.co.il';

-- Check all authentication providers for all users
SELECT 
    'ALL USERS AUTH PROVIDERS' as check_type,
    email,
    raw_app_meta_data->>'provider' as provider,
    CASE 
        WHEN raw_app_meta_data->>'provider' = 'google' THEN '✅ Google'
        WHEN raw_app_meta_data->>'provider' = 'email' THEN '📧 Email'
        ELSE '❓ Unknown'
    END as provider_display,
    last_sign_in_at
FROM auth.users 
ORDER BY last_sign_in_at DESC;

-- Provide Google OAuth troubleshooting steps
SELECT 
    'GOOGLE OAUTH TROUBLESHOOTING' as check_type,
    'If Google OAuth fails, check these in Supabase Dashboard:' as step1,
    '1. Go to Authentication → Providers → Google' as step2,
    '2. Ensure Google OAuth is enabled' as step3,
    '3. Verify Client ID and Secret are set' as step4,
    '4. Check Authorized redirect URIs include your domain' as step5;
