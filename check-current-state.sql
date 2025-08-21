-- Check current database state after restoration
-- This will help us understand what's available

-- Check if auth.users table exists and has data
SELECT 
    'auth.users count' as table_name,
    COUNT(*) as count
FROM auth.users;

-- Check if customers table exists
SELECT 
    'customers table exists' as check_type,
    EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'customers'
    ) as exists;

-- Check if youtube_channels table exists
SELECT 
    'youtube_channels table exists' as check_type,
    EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'youtube_channels'
    ) as exists;

-- Check if system_config table exists
SELECT 
    'system_config table exists' as check_type,
    EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'system_config'
    ) as exists;

-- Check if owner_config table exists
SELECT 
    'owner_config table exists' as check_type,
    EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'owner_config'
    ) as exists;

-- Check for yacov@ygl.co.il in auth.users
SELECT 
    'yacov user in auth.users' as check_type,
    COUNT(*) as count
FROM auth.users 
WHERE email = 'yacov@ygl.co.il';

-- Check for yacov@ygl.co.il in customers
SELECT 
    'yacov user in customers' as check_type,
    COUNT(*) as count
FROM customers 
WHERE email = 'yacov@ygl.co.il'; 