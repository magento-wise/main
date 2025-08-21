-- Comprehensive user check and fix
-- This will show us exactly what's missing

-- Check what users exist in auth.users
SELECT 
    'All users in auth.users' as check_type,
    id::text,
    email,
    email_confirmed_at IS NOT NULL as email_confirmed,
    created_at
FROM auth.users
ORDER BY created_at DESC;

-- Check if yacov@ygl.co.il exists specifically
SELECT 
    'yacov@ygl.co.il check' as check_type,
    CASE 
        WHEN EXISTS (SELECT 1 FROM auth.users WHERE email = 'yacov@ygl.co.il') 
        THEN 'EXISTS' 
        ELSE 'MISSING' 
    END as status,
    COUNT(*) as count
FROM auth.users 
WHERE email = 'yacov@ygl.co.il';

-- Check customer records
SELECT 
    'Customer records' as check_type,
    id::text,
    user_id::text,
    email,
    created_at
FROM customers
ORDER BY created_at DESC;

-- Check owner config
SELECT 
    'Owner config entries' as check_type,
    id::text,
    owner_user_id::text,
    created_at
FROM owner_config;

-- If user doesn't exist, we need to create it
-- Since we can't directly insert into auth.users, we need manual creation

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'yacov@ygl.co.il') THEN
        RAISE NOTICE 'USER yacov@ygl.co.il DOES NOT EXIST IN auth.users';
        RAISE NOTICE 'You need to create this user manually in Supabase Dashboard';
        RAISE NOTICE 'Steps:';
        RAISE NOTICE '1. Go to Supabase Dashboard → Authentication → Users';
        RAISE NOTICE '2. Click "Add User"';
        RAISE NOTICE '3. Email: yacov@ygl.co.il';
        RAISE NOTICE '4. Set a password';
        RAISE NOTICE '5. Check "Email Confirmed"';
        RAISE NOTICE '6. Click "Create User"';
        RAISE NOTICE '7. Then run the link-user.sql script';
    ELSE
        RAISE NOTICE 'User yacov@ygl.co.il EXISTS - checking links...';
    END IF;
END $$;

-- Show summary
SELECT 
    'Summary' as check_type,
    (SELECT COUNT(*) FROM auth.users) as total_users,
    (SELECT COUNT(*) FROM auth.users WHERE email = 'yacov@ygl.co.il') as yacov_user_exists,
    (SELECT COUNT(*) FROM customers WHERE email = 'yacov@ygl.co.il') as customer_record_exists,
    (SELECT COUNT(*) FROM owner_config) as owner_config_entries;
