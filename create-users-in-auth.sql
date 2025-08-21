-- Create Users in Supabase Auth
-- This script creates users in the auth.users table

-- Note: This requires admin privileges in Supabase
-- If you don't have admin access, use the Supabase Dashboard instead

-- Step 1: Create user for yacov@ygl.co.il
INSERT INTO auth.users (
    instance_id,
    id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    recovery_sent_at,
    last_sign_in_at,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at,
    confirmation_token,
    email_change,
    email_change_token_new,
    recovery_token
) VALUES (
    '00000000-0000-0000-0000-000000000000',
    gen_random_uuid(),
    'authenticated',
    'authenticated',
    'yacov@ygl.co.il',
    crypt('Yacov2025!', gen_salt('bf')),
    NOW(),
    NULL,
    NULL,
    '{"provider": "email", "providers": ["email"]}',
    '{"full_name": "Yacov"}',
    NOW(),
    NOW(),
    '',
    '',
    '',
    ''
);

-- Step 2: Create user for miron@it-guru.co.il
INSERT INTO auth.users (
    instance_id,
    id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    recovery_sent_at,
    last_sign_in_at,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at,
    confirmation_token,
    email_change,
    email_change_token_new,
    recovery_token
) VALUES (
    '00000000-0000-0000-0000-000000000000',
    gen_random_uuid(),
    'authenticated',
    'authenticated',
    'miron@it-guru.co.il',
    crypt('Miron2025!', gen_salt('bf')),
    NOW(),
    NULL,
    NULL,
    '{"provider": "email", "providers": ["email"]}',
    '{"full_name": "Miron"}',
    NOW(),
    NOW(),
    '',
    '',
    '',
    ''
);

-- Step 3: Verify users were created
SELECT 
    'USERS CREATED' as step,
    id,
    email,
    email_confirmed_at,
    created_at
FROM auth.users 
WHERE email IN ('yacov@ygl.co.il', 'miron@it-guru.co.il')
ORDER BY email;

-- Step 4: Update customer records with the new user IDs
UPDATE public.customers 
SET user_id = (
    SELECT id FROM auth.users 
    WHERE email = customers.email
    LIMIT 1
)
WHERE email IN ('yacov@ygl.co.il', 'miron@it-guru.co.il');

-- Step 5: Verify customer records are linked
SELECT 
    'CUSTOMER RECORDS LINKED' as step,
    c.id as customer_id,
    c.user_id,
    c.email,
    c.full_name,
    u.email as auth_email
FROM public.customers c
JOIN auth.users u ON c.user_id = u.id
WHERE c.email IN ('yacov@ygl.co.il', 'miron@it-guru.co.il')
ORDER BY c.email;
