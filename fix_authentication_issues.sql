-- Fix Authentication Issues
-- This script diagnoses and fixes authentication problems

-- 1. Check if auth.users table exists and has data
SELECT 'auth.users table check' as check_type, COUNT(*) as user_count FROM auth.users;

-- 2. Check if customers table exists and has data
SELECT 'customers table check' as check_type, COUNT(*) as customer_count FROM customers;

-- 3. Check RLS status on auth.users (should be disabled)
SELECT 'auth.users RLS status' as check_type, 
       CASE WHEN EXISTS (
         SELECT 1 FROM pg_tables 
         WHERE schemaname = 'auth' 
         AND tablename = 'users' 
         AND rowsecurity = true
       ) THEN 'ENABLED' ELSE 'DISABLED' END as rls_status;

-- 4. Disable RLS on auth schema tables if enabled
DO $$
DECLARE
    table_record RECORD;
BEGIN
    FOR table_record IN 
        SELECT schemaname, tablename 
        FROM pg_tables 
        WHERE schemaname = 'auth' 
        AND rowsecurity = true
    LOOP
        BEGIN
            EXECUTE format('ALTER TABLE %I.%I DISABLE ROW LEVEL SECURITY', table_record.schemaname, table_record.tablename);
            RAISE NOTICE 'Disabled RLS on auth.%', table_record.tablename;
        EXCEPTION WHEN OTHERS THEN
            RAISE NOTICE 'Error disabling RLS on auth.%: %', table_record.tablename, SQLERRM;
        END;
    END LOOP;
END $$;

-- 5. Ensure service role has access to auth schema
GRANT USAGE ON SCHEMA auth TO service_role;
GRANT ALL ON ALL TABLES IN SCHEMA auth TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA auth TO service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA auth TO service_role;

-- 6. Ensure authenticated users can access auth schema
GRANT USAGE ON SCHEMA auth TO authenticated;
GRANT SELECT ON ALL TABLES IN SCHEMA auth TO authenticated;

-- 7. Check if there are any broken user-customer relationships
SELECT 'User-Customer relationship check' as check_type,
       COUNT(*) as orphaned_users
FROM auth.users u
LEFT JOIN customers c ON u.id = c.user_id
WHERE c.user_id IS NULL;

-- 8. Create missing customer records for existing users
INSERT INTO customers (user_id, email, full_name, created_at, updated_at)
SELECT 
    u.id,
    u.email,
    COALESCE(u.raw_user_meta_data->>'full_name', u.email),
    u.created_at,
    u.updated_at
FROM auth.users u
LEFT JOIN customers c ON u.id = c.user_id
WHERE c.user_id IS NULL
ON CONFLICT (user_id) DO NOTHING;

-- 9. Verify the fix
SELECT 'Verification - Total users' as check_type, COUNT(*) as count FROM auth.users
UNION ALL
SELECT 'Verification - Total customers' as check_type, COUNT(*) as count FROM customers
UNION ALL
SELECT 'Verification - Orphaned users' as check_type, COUNT(*) as count 
FROM auth.users u
LEFT JOIN customers c ON u.id = c.user_id
WHERE c.user_id IS NULL;

-- 10. Test authentication access
SELECT 'Authentication test' as test_type,
       'auth.users accessible' as test_name,
       CASE WHEN EXISTS (
         SELECT 1 FROM auth.users LIMIT 1
       ) THEN 'PASS' ELSE 'FAIL' END as result;
