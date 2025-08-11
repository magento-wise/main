-- Simple user check - no UNION queries
-- This will show us the current state

-- Check total users in auth.users
SELECT 
    'Total users in auth.users' as check_type,
    COUNT(*) as count
FROM auth.users;

-- Check if yacov@ygl.co.il exists in auth.users
SELECT 
    'yacov@ygl.co.il in auth.users' as check_type,
    COUNT(*) as count
FROM auth.users 
WHERE email = 'yacov@ygl.co.il';

-- Check customer records
SELECT 
    'Total customer records' as check_type,
    COUNT(*) as count
FROM customers;

-- Check if yacov@ygl.co.il exists in customers
SELECT 
    'yacov@ygl.co.il in customers' as check_type,
    COUNT(*) as count
FROM customers 
WHERE email = 'yacov@ygl.co.il';

-- Check owner config
SELECT 
    'Total owner config entries' as check_type,
    COUNT(*) as count
FROM owner_config;

-- Check if yacov@ygl.co.il has owner access
SELECT 
    'yacov@ygl.co.il owner access' as check_type,
    COUNT(*) as count
FROM owner_config 
WHERE owner_user_id = (SELECT id FROM auth.users WHERE email = 'yacov@ygl.co.il');

-- Show any existing users (first 5)
SELECT 
    'Existing users (first 5)' as check_type,
    email,
    email_confirmed_at IS NOT NULL as email_confirmed
FROM auth.users
ORDER BY created_at DESC
LIMIT 5;
