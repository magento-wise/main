-- Fix email/password login for yacov@ygl.co.il
-- This will enable email/password authentication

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

-- Step 4: Create a password reset for the user
-- Note: This will send a password reset email to yacov@ygl.co.il
SELECT 
    'PASSWORD RESET INSTRUCTIONS' as check_type,
    'To enable email/password login:' as instruction1,
    '1. Go to Supabase Dashboard → Authentication → Users' as step1,
    '2. Find yacov@ygl.co.il in the users list' as step2,
    '3. Click "Reset Password" button' as step3,
    '4. Check your email for the reset link' as step4,
    '5. Set a new password using the link' as step5,
    '6. Try logging in with email/password' as step6;

-- Step 5: Verify the changes
SELECT 
    'VERIFICATION' as check_type,
    email,
    CASE 
        WHEN email_confirmed_at IS NOT NULL THEN '✅ Email confirmed'
        ELSE '❌ Email not confirmed'
    END as email_status,
    raw_app_meta_data->>'provider' as provider,
    'Password reset required via Supabase Dashboard' as next_step
FROM auth.users 
WHERE email = 'yacov@ygl.co.il';
