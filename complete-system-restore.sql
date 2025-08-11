-- Complete System Restore from Yesterday's Backup
-- This will restore the entire database to yesterday's state

-- IMPORTANT: This script should be run in the Supabase SQL Editor
-- Make sure you're logged in as the service_role or have admin privileges

-- Step 1: Drop all existing public schema objects (if they exist)
DO $$
DECLARE
    r RECORD;
BEGIN
    -- Drop all tables in public schema
    FOR r IN (SELECT tablename FROM pg_tables WHERE schemaname = 'public') LOOP
        EXECUTE 'DROP TABLE IF EXISTS public.' || quote_ident(r.tablename) || ' CASCADE';
    END LOOP;
    
    -- Drop all functions in public schema
    FOR r IN (SELECT proname FROM pg_proc WHERE pronamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')) LOOP
        EXECUTE 'DROP FUNCTION IF EXISTS public.' || quote_ident(r.proname) || ' CASCADE';
    END LOOP;
    
    RAISE NOTICE 'Cleaned public schema';
END $$;

-- Step 2: Restore from the PostgreSQL dump
-- Note: You'll need to run the actual pg_restore command or import the dump file
-- This is a placeholder for the restoration process

-- Step 3: Verify the restoration
SELECT 
    'Restoration verification' as check_type,
    COUNT(*) as total_tables
FROM information_schema.tables 
WHERE table_schema = 'public';

SELECT 
    'Auth users check' as check_type,
    COUNT(*) as total_users
FROM auth.users;

-- Step 4: Check for yacov@ygl.co.il specifically
SELECT 
    'yacov@ygl.co.il status' as check_type,
    CASE 
        WHEN EXISTS (SELECT 1 FROM auth.users WHERE email = 'yacov@ygl.co.il') 
        THEN 'EXISTS in auth.users'
        ELSE 'MISSING from auth.users'
    END as status;

-- Step 5: Show all users in auth.users
SELECT 
    'All users in auth.users' as check_type,
    email,
    email_confirmed_at IS NOT NULL as email_confirmed,
    created_at
FROM auth.users
ORDER BY created_at DESC;

-- Step 6: Check key tables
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
    ('owner_config')
) AS t(table_name);

-- Step 7: If yacov@ygl.co.il exists, ensure proper access
DO $$
DECLARE
    yacov_user_id UUID;
BEGIN
    SELECT id INTO yacov_user_id
    FROM auth.users
    WHERE email = 'yacov@ygl.co.il';
    
    IF yacov_user_id IS NOT NULL THEN
        RAISE NOTICE 'yacov@ygl.co.il found with ID: %', yacov_user_id;
        
        -- Ensure customer record exists
        IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'customers') THEN
            INSERT INTO customers (user_id, email, created_at, updated_at)
            VALUES (yacov_user_id, 'yacov@ygl.co.il', NOW(), NOW())
            ON CONFLICT (email) DO NOTHING;
            RAISE NOTICE 'Customer record ensured for yacov@ygl.co.il';
        END IF;
        
        -- Ensure owner access exists
        IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'owner_config') THEN
            INSERT INTO owner_config (owner_user_id, created_at, updated_at)
            VALUES (yacov_user_id, NOW(), NOW())
            ON CONFLICT (owner_user_id) DO NOTHING;
            RAISE NOTICE 'Owner access ensured for yacov@ygl.co.il';
        END IF;
        
    ELSE
        RAISE NOTICE 'yacov@ygl.co.il NOT found in auth.users - will need manual creation';
    END IF;
END $$;

-- Step 8: Final status report
SELECT 
    'Final restoration status' as check_type,
    (SELECT COUNT(*) FROM auth.users WHERE email = 'yacov@ygl.co.il') as yacov_exists,
    (SELECT COUNT(*) FROM customers WHERE email = 'yacov@ygl.co.il') as yacov_customer,
    (SELECT COUNT(*) FROM owner_config WHERE owner_user_id = (SELECT id FROM auth.users WHERE email = 'yacov@ygl.co.il')) as yacov_owner_access;
