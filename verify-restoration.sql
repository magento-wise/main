-- Verify Restoration Success
-- Run this after the restoration to check if everything is working

-- Step 1: Check if yacov@ygl.co.il exists
SELECT 
    'yacov@ygl.co.il status' as check_type,
    CASE 
        WHEN EXISTS (SELECT 1 FROM auth.users WHERE email = 'yacov@ygl.co.il') 
        THEN 'EXISTS in auth.users'
        ELSE 'MISSING from auth.users'
    END as status;

-- Step 2: Show all users in auth.users
SELECT 
    'All users in auth.users' as check_type,
    email,
    email_confirmed_at IS NOT NULL as email_confirmed,
    created_at
FROM auth.users
ORDER BY created_at DESC;

-- Step 3: Check key tables exist
SELECT 
    'Key tables check' as check_type,
    table_name,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = t.table_name)
        THEN 'EXISTS'
        ELSE 'MISSING'
    END as status
FROM (VALUES 
    ('customers'),
    ('youtube_channels'),
    ('articles'),
    ('system_config'),
    ('owner_config'),
    ('platform_api_keys')
) AS t(table_name);

-- Step 4: Check if yacov@ygl.co.il has proper access
SELECT 
    'yacov@ygl.co.il access check' as check_type,
    (SELECT COUNT(*) FROM auth.users WHERE email = 'yacov@ygl.co.il') as in_auth_users,
    (SELECT COUNT(*) FROM customers WHERE email = 'yacov@ygl.co.il') as in_customers,
    (SELECT COUNT(*) FROM owner_config WHERE owner_user_id = (SELECT id FROM auth.users WHERE email = 'yacov@ygl.co.il')) as in_owner_config;

-- Step 5: Check YouTube channels data
SELECT 
    'YouTube channels data' as check_type,
    COUNT(*) as total_channels,
    COUNT(DISTINCT user_id) as unique_users
FROM youtube_channels;

-- Step 6: Check articles data
SELECT 
    'Articles data' as check_type,
    COUNT(*) as total_articles,
    COUNT(DISTINCT user_id) as unique_users
FROM articles;

-- Step 7: Check system configuration
SELECT 
    'System configuration' as check_type,
    config_key,
    config_value
FROM system_config
ORDER BY config_key;

-- Step 8: Check cron jobs
SELECT 
    'Cron jobs check' as check_type,
    COUNT(*) as active_jobs
FROM cron.job
WHERE active = true;

-- Step 9: Check if essential functions exist
SELECT 
    'Essential functions check' as check_type,
    routine_name,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.routines WHERE routine_schema = 'public' AND routine_name = f.routine_name)
        THEN 'EXISTS'
        ELSE 'MISSING'
    END as status
FROM (VALUES 
    ('parse_duration_to_seconds'),
    ('get_active_cron_jobs')
) AS f(routine_name);

-- Step 10: Final restoration status
SELECT 
    'RESTORATION STATUS' as check_type,
    CASE 
        WHEN (SELECT COUNT(*) FROM auth.users WHERE email = 'yacov@ygl.co.il') > 0 
        AND (SELECT COUNT(*) FROM customers WHERE email = 'yacov@ygl.co.il') > 0
        AND (SELECT COUNT(*) FROM owner_config WHERE owner_user_id = (SELECT id FROM auth.users WHERE email = 'yacov@ygl.co.il')) > 0
        THEN '✅ RESTORATION SUCCESSFUL'
        ELSE '❌ RESTORATION INCOMPLETE - NEEDS FIXING'
    END as status;
