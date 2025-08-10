-- Diagnose Authentication Issues
-- This script checks the current state and provides fixes

-- 1. Check current user status
SELECT 'Current Users' as info_type,
       COUNT(*) as total_users,
       COUNT(CASE WHEN email_confirmed_at IS NOT NULL THEN 1 END) as confirmed_users,
       COUNT(CASE WHEN last_sign_in_at IS NOT NULL THEN 1 END) as active_users
FROM auth.users;

-- 2. Show recent users with their status
SELECT 'Recent Users Status' as info_type,
       email,
       created_at,
       email_confirmed_at,
       last_sign_in_at,
       CASE WHEN email_confirmed_at IS NOT NULL THEN 'CONFIRMED' ELSE 'UNCONFIRMED' END as status
FROM auth.users
ORDER BY created_at DESC
LIMIT 10;

-- 3. Check RLS status on auth tables
SELECT 'Auth Tables RLS Status' as info_type,
       schemaname,
       tablename,
       CASE WHEN rowsecurity THEN 'ENABLED' ELSE 'DISABLED' END as rls_status
FROM pg_tables 
WHERE schemaname = 'auth'
AND tablename NOT LIKE 'pg_%'
ORDER BY tablename;

-- 4. Check permissions on auth schema
SELECT 'Auth Schema Permissions' as info_type,
       grantee,
       privilege_type,
       table_name
FROM information_schema.role_table_grants 
WHERE table_schema = 'auth'
AND grantee IN ('authenticated', 'service_role', 'anon')
ORDER BY grantee, table_name;

-- 5. Emergency fix: Disable RLS on auth tables and grant permissions
DO $$
DECLARE
    table_record RECORD;
BEGIN
    RAISE NOTICE 'Emergency fix: Disabling RLS on auth tables...';
    
    FOR table_record IN 
        SELECT schemaname, tablename 
        FROM pg_tables 
        WHERE schemaname = 'auth'
        AND rowsecurity = true
        AND tablename NOT LIKE 'pg_%'
    LOOP
        BEGIN
            EXECUTE format('ALTER TABLE %I.%I DISABLE ROW LEVEL SECURITY', table_record.schemaname, table_record.tablename);
            RAISE NOTICE '✓ Disabled RLS on auth.%', table_record.tablename;
        EXCEPTION WHEN OTHERS THEN
            RAISE NOTICE '✗ Error disabling RLS on auth.%: %', table_record.tablename, SQLERRM;
        END;
    END LOOP;
END $$;

-- 6. Grant full permissions to service_role for auth
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA auth TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA auth TO service_role;
GRANT ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA auth TO service_role;

-- 7. Grant select permissions to authenticated users for auth
GRANT SELECT ON ALL TABLES IN SCHEMA auth TO authenticated;

-- 8. Test auth access
SELECT 'Auth Access Test' as test_type,
       CASE WHEN EXISTS (SELECT 1 FROM auth.users LIMIT 1) THEN 'PASS' ELSE 'FAIL' END as auth_users_accessible;

-- 9. Check if any users exist
SELECT 'User Count Test' as test_type,
       COUNT(*) as user_count,
       CASE WHEN COUNT(*) > 0 THEN 'USERS EXIST' ELSE 'NO USERS' END as status
FROM auth.users;

-- 10. Show unconfirmed users (these might need email confirmation)
SELECT 'Unconfirmed Users' as info_type,
       email,
       created_at,
       'NEEDS EMAIL CONFIRMATION' as action_needed
FROM auth.users
WHERE email_confirmed_at IS NULL
ORDER BY created_at DESC;
