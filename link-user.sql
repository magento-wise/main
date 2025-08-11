-- Link user script
-- Run this AFTER creating yacov@ygl.co.il in Supabase Auth

-- Update customer record with the real user_id
UPDATE customers 
SET user_id = (
    SELECT id FROM auth.users WHERE email = 'yacov@ygl.co.il'
),
updated_at = NOW()
WHERE email = 'yacov@ygl.co.il';

-- Update owner_config with the real user_id
UPDATE owner_config 
SET owner_user_id = (
    SELECT id FROM auth.users WHERE email = 'yacov@ygl.co.il'
),
updated_at = NOW()
WHERE owner_user_id IN (
    SELECT user_id FROM customers WHERE email = 'yacov@ygl.co.il'
);

-- Ensure email is confirmed
UPDATE auth.users
SET email_confirmed_at = COALESCE(email_confirmed_at, NOW())
WHERE email = 'yacov@ygl.co.il';

-- Show final status
SELECT 
    'User authentication status' as check_type,
    COUNT(*) as auth_users_count
FROM auth.users 
WHERE email = 'yacov@ygl.co.il';

SELECT 
    'Customer record status' as check_type,
    COUNT(*) as customers_count,
    COUNT(CASE WHEN user_id IS NOT NULL THEN 1 END) as linked_customers
FROM customers 
WHERE email = 'yacov@ygl.co.il';

SELECT 
    'Owner access status' as check_type,
    COUNT(*) as owner_config_count
FROM owner_config 
WHERE owner_user_id = (SELECT id FROM auth.users WHERE email = 'yacov@ygl.co.il');

-- Show the actual user details
SELECT 
    'User details' as check_type,
    id,
    email,
    email_confirmed_at IS NOT NULL as email_confirmed,
    created_at
FROM auth.users 
WHERE email = 'yacov@ygl.co.il';
