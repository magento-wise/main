-- Create user from backup data
-- This script will recreate yacov@ygl.co.il from the backup

-- First, let's check what users exist in auth.users
SELECT 
    'Existing users in auth.users' as check_type,
    id,
    email,
    email_confirmed_at IS NOT NULL as email_confirmed,
    created_at
FROM auth.users
ORDER BY created_at DESC
LIMIT 10;

-- Check if there are any users at all
SELECT 
    'Total users count' as check_type,
    COUNT(*) as total_users
FROM auth.users;

-- If no users exist, we need to create the user manually
-- Since we can't directly insert into auth.users (it's managed by Supabase Auth),
-- we need to create the user through the application or Supabase Dashboard

-- For now, let's create a placeholder customer record that can be linked later
INSERT INTO customers (user_id, email, created_at, updated_at)
VALUES (
    gen_random_uuid(), -- This will be a placeholder UUID
    'yacov@ygl.co.il', 
    NOW(), 
    NOW()
)
ON CONFLICT (email) DO NOTHING;

-- Create a placeholder owner_config entry
INSERT INTO owner_config (owner_user_id, created_at, updated_at)
SELECT 
    c.user_id,
    NOW(),
    NOW()
FROM customers c
WHERE c.email = 'yacov@ygl.co.il'
AND NOT EXISTS (
    SELECT 1 FROM owner_config 
    WHERE owner_user_id = c.user_id
);

-- Show current status
SELECT 
    'Customer record status' as check_type,
    COUNT(*) as customers_count
FROM customers 
WHERE email = 'yacov@ygl.co.il';

SELECT 
    'Owner config status' as check_type,
    COUNT(*) as owner_config_count
FROM owner_config;

-- Instructions for next steps
SELECT 
    'NEXT STEPS' as instruction,
    '1. Go to Supabase Dashboard → Authentication → Users' as step1,
    '2. Click "Add User" and create yacov@ygl.co.il' as step2,
    '3. Set a password and confirm the email' as step3,
    '4. Then run the link-user.sql script' as step4;
