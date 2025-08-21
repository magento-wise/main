-- Fix authentication configuration and provide manual login solution
-- This script will help resolve login issues

-- Step 1: Check if yacov@ygl.co.il has a password set
SELECT 
    'PASSWORD CHECK' as check_type,
    email,
    CASE 
        WHEN encrypted_password IS NOT NULL AND encrypted_password != '' THEN '✅ Has password'
        ELSE '❌ No password set'
    END as password_status,
    CASE 
        WHEN email_confirmed_at IS NOT NULL THEN '✅ Email confirmed'
        ELSE '❌ Email not confirmed'
    END as email_status
FROM auth.users 
WHERE email = 'yacov@ygl.co.il';

-- Step 2: Check all users and their authentication status
SELECT 
    'ALL USERS AUTH STATUS' as check_type,
    email,
    CASE 
        WHEN encrypted_password IS NOT NULL AND encrypted_password != '' THEN '✅ Has password'
        ELSE '❌ No password'
    END as password_status,
    CASE 
        WHEN email_confirmed_at IS NOT NULL THEN '✅ Confirmed'
        ELSE '❌ Not confirmed'
    END as email_status,
    CASE 
        WHEN raw_app_meta_data->>'provider' = 'google' THEN 'Google'
        WHEN raw_app_meta_data->>'provider' = 'email' THEN 'Email'
        ELSE 'Unknown'
    END as provider,
    created_at,
    last_sign_in_at
FROM auth.users
ORDER BY created_at DESC;

-- Step 3: Provide manual login instructions
SELECT 
    'MANUAL LOGIN SOLUTION' as check_type,
    CASE 
        WHEN (SELECT COUNT(*) FROM auth.users WHERE email = 'yacov@ygl.co.il' AND encrypted_password IS NOT NULL AND encrypted_password != '') > 0
        THEN '✅ User has password - Try email/password login'
        ELSE '❌ User has no password - Use Google Auth or reset password in Supabase Dashboard'
    END as login_method;

-- Step 4: Check if we can create a temporary password reset
SELECT 
    'PASSWORD RESET OPTION' as check_type,
    CASE 
        WHEN (SELECT COUNT(*) FROM auth.users WHERE email = 'yacov@ygl.co.il') > 0
        THEN '✅ User exists - Go to Supabase Dashboard → Authentication → Users → Find yacov@ygl.co.il → Reset Password'
        ELSE '❌ User does not exist - Create user first in Supabase Dashboard'
    END as reset_instructions;

-- Step 5: Show Google OAuth recommendation
SELECT 
    'GOOGLE OAUTH RECOMMENDATION' as check_type,
    '✅ RECOMMENDED: Use Google OAuth instead of email/password' as recommendation,
    '1. Go to your app login page' as step1,
    '2. Click "Continue with Google"' as step2,
    '3. Complete Google OAuth flow' as step3,
    '4. This bypasses password issues' as step4;

