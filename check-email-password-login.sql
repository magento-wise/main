-- Check and fix email/password login for yacov@ygl.co.il
-- This will ensure email/password authentication works properly

-- Step 1: Check current authentication status
SELECT 
    'CURRENT AUTH STATUS' as check_type,
    email,
    CASE 
        WHEN encrypted_password IS NOT NULL AND encrypted_password != '' THEN '✅ Has password'
        ELSE '❌ No password set'
    END as password_status,
    CASE 
        WHEN email_confirmed_at IS NOT NULL THEN '✅ Email confirmed'
        ELSE '❌ Email not confirmed'
    END as email_status,
    raw_app_meta_data->>'provider' as provider
FROM auth.users 
WHERE email = 'yacov@ygl.co.il';

-- Step 2: Confirm email if not confirmed
UPDATE auth.users 
SET email_confirmed_at = NOW()
WHERE email = 'yacov@ygl.co.il' 
AND email_confirmed_at IS NULL;

-- Step 3: Enable email/password authentication
UPDATE auth.users 
SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) || 
    '{"provider": "email", "providers": ["email", "google"]}'::jsonb
WHERE email = 'yacov@ygl.co.il';

-- Step 4: Verify the changes
SELECT 
    'VERIFICATION' as check_type,
    email,
    CASE 
        WHEN email_confirmed_at IS NOT NULL THEN '✅ Email confirmed'
        ELSE '❌ Email not confirmed'
    END as email_status,
    raw_app_meta_data->>'provider' as provider,
    'Password: 45154515' as login_info
FROM auth.users 
WHERE email = 'yacov@ygl.co.il';
