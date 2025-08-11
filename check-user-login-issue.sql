-- Check user login issue for yacov@ygl.co.il
-- This will help diagnose why the user can't log in

-- Check if user exists in auth.users
SELECT 
    id,
    email,
    email_confirmed_at,
    created_at,
    updated_at,
    last_sign_in_at,
    raw_app_meta_data,
    raw_user_meta_data
FROM auth.users 
WHERE email = 'yacov@ygl.co.il';

-- Check if user exists in public.customers table
SELECT 
    id,
    user_id,
    email,
    created_at,
    updated_at
FROM customers 
WHERE email = 'yacov@ygl.co.il';

-- Check if there are any authentication issues
SELECT 
    'auth.users count' as table_name,
    COUNT(*) as count
FROM auth.users 
WHERE email = 'yacov@ygl.co.il'

UNION ALL

SELECT 
    'customers count' as table_name,
    COUNT(*) as count
FROM customers 
WHERE email = 'yacov@ygl.co.il';

-- Check for any recent authentication failures
SELECT 
    'Recent auth events' as info,
    COUNT(*) as count
FROM auth.audit_log_entries 
WHERE user_id IN (
    SELECT id FROM auth.users WHERE email = 'yacov@ygl.co.il'
)
AND created_at > NOW() - INTERVAL '24 hours';

-- Check if user has any active sessions
SELECT 
    'Active sessions' as info,
    COUNT(*) as count
FROM auth.sessions 
WHERE user_id IN (
    SELECT id FROM auth.users WHERE email = 'yacov@ygl.co.il'
);

-- Check RLS policies on customers table
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies 
WHERE tablename = 'customers';

-- Check if there are any authentication-related errors in logs
SELECT 
    'Auth errors in last 24h' as info,
    COUNT(*) as count
FROM auth.audit_log_entries 
WHERE event_type LIKE '%error%'
AND created_at > NOW() - INTERVAL '24 hours';
