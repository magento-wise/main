-- Diagnostic script to check user authentication issues
-- Run this to see what's happening with yacov@ygl.co.il

-- Check if user exists in auth.users
SELECT 
    'auth.users check' as check_type,
    id,
    email,
    email_confirmed_at IS NOT NULL as email_confirmed,
    created_at,
    last_sign_in_at
FROM auth.users 
WHERE email = 'yacov@ygl.co.il';

-- Check if user exists in customers table
SELECT 
    'customers check' as check_type,
    id,
    user_id,
    email,
    created_at
FROM customers 
WHERE email = 'yacov@ygl.co.il';

-- Check owner_config table
SELECT 
    'owner_config check' as check_type,
    id,
    owner_user_id,
    created_at
FROM owner_config;

-- Check if there are any users in auth.users at all
SELECT 
    'all auth.users' as check_type,
    COUNT(*) as total_users,
    COUNT(CASE WHEN email_confirmed_at IS NOT NULL THEN 1 END) as confirmed_users
FROM auth.users;

-- Check if there are any customers at all
SELECT 
    'all customers' as check_type,
    COUNT(*) as total_customers,
    COUNT(CASE WHEN user_id IS NOT NULL THEN 1 END) as customers_with_user_id
FROM customers;

-- Check if the user exists but with different email format
SELECT 
    'similar emails' as check_type,
    id,
    email,
    email_confirmed_at IS NOT NULL as email_confirmed
FROM auth.users 
WHERE email LIKE '%yacov%' OR email LIKE '%ygl%';

-- Check if there are any recent authentication events
SELECT 
    'recent auth events' as check_type,
    COUNT(*) as total_events
FROM auth.audit_log_entries
WHERE created_at > NOW() - INTERVAL '24 hours';
