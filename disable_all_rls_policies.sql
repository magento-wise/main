-- Disable ALL RLS Policies Across the Entire Application
-- This will disable RLS on all tables in all schemas (except system schemas)

-- 1. Disable RLS on all tables in public schema
DO $$
DECLARE
    table_record RECORD;
BEGIN
    RAISE NOTICE 'Disabling RLS on all tables in public schema...';
    
    FOR table_record IN 
        SELECT schemaname, tablename 
        FROM pg_tables 
        WHERE schemaname = 'public'
        AND rowsecurity = true
        AND tablename NOT LIKE 'pg_%'
        AND tablename NOT LIKE 'information_schema%'
    LOOP
        BEGIN
            EXECUTE format('ALTER TABLE %I.%I DISABLE ROW LEVEL SECURITY', table_record.schemaname, table_record.tablename);
            RAISE NOTICE '✓ Disabled RLS on public.%', table_record.tablename;
        EXCEPTION WHEN OTHERS THEN
            RAISE NOTICE '✗ Error disabling RLS on public.%: %', table_record.tablename, SQLERRM;
        END;
    END LOOP;
END $$;

-- 2. Disable RLS on all tables in auth schema
DO $$
DECLARE
    table_record RECORD;
BEGIN
    RAISE NOTICE 'Disabling RLS on all tables in auth schema...';
    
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

-- 3. Disable RLS on all tables in storage schema
DO $$
DECLARE
    table_record RECORD;
BEGIN
    RAISE NOTICE 'Disabling RLS on all tables in storage schema...';
    
    FOR table_record IN 
        SELECT schemaname, tablename 
        FROM pg_tables 
        WHERE schemaname = 'storage'
        AND rowsecurity = true
        AND tablename NOT LIKE 'pg_%'
    LOOP
        BEGIN
            EXECUTE format('ALTER TABLE %I.%I DISABLE ROW LEVEL SECURITY', table_record.schemaname, table_record.tablename);
            RAISE NOTICE '✓ Disabled RLS on storage.%', table_record.tablename;
        EXCEPTION WHEN OTHERS THEN
            RAISE NOTICE '✗ Error disabling RLS on storage.%: %', table_record.tablename, SQLERRM;
        END;
    END LOOP;
END $$;

-- 4. Disable RLS on all tables in any other custom schemas
DO $$
DECLARE
    table_record RECORD;
BEGIN
    RAISE NOTICE 'Disabling RLS on all tables in other schemas...';
    
    FOR table_record IN 
        SELECT schemaname, tablename 
        FROM pg_tables 
        WHERE schemaname NOT IN ('public', 'auth', 'storage', 'information_schema', 'pg_catalog', 'pg_toast')
        AND rowsecurity = true
        AND tablename NOT LIKE 'pg_%'
    LOOP
        BEGIN
            EXECUTE format('ALTER TABLE %I.%I DISABLE ROW LEVEL SECURITY', table_record.schemaname, table_record.tablename);
            RAISE NOTICE '✓ Disabled RLS on %.%', table_record.schemaname, table_record.tablename;
        EXCEPTION WHEN OTHERS THEN
            RAISE NOTICE '✗ Error disabling RLS on %.%: %', table_record.schemaname, table_record.tablename, SQLERRM;
        END;
    END LOOP;
END $$;

-- 5. Grant full permissions to service_role
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA auth TO service_role;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA storage TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA auth TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA storage TO service_role;
GRANT ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA auth TO service_role;
GRANT ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA storage TO service_role;

-- 6. Grant full permissions to authenticated users
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA public TO authenticated;
GRANT SELECT ON ALL TABLES IN SCHEMA auth TO authenticated;
GRANT SELECT ON ALL TABLES IN SCHEMA storage TO authenticated;

-- 7. Grant full permissions to anon users (if needed for public access)
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO anon;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO anon;
GRANT ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA public TO anon;

-- 8. Verify RLS is disabled on all tables
SELECT 'RLS Status Report' as report_type;

SELECT 
    schemaname,
    tablename,
    CASE WHEN rowsecurity THEN 'ENABLED' ELSE 'DISABLED' END as rls_status
FROM pg_tables 
WHERE schemaname IN ('public', 'auth', 'storage')
AND tablename NOT LIKE 'pg_%'
AND tablename NOT LIKE 'information_schema%'
ORDER BY schemaname, tablename;

-- 9. Count tables with RLS still enabled (should be 0)
SELECT 'Summary' as summary_type,
       COUNT(*) as total_tables,
       COUNT(CASE WHEN rowsecurity THEN 1 END) as tables_with_rls_enabled,
       COUNT(CASE WHEN NOT rowsecurity THEN 1 END) as tables_with_rls_disabled
FROM pg_tables 
WHERE schemaname IN ('public', 'auth', 'storage')
AND tablename NOT LIKE 'pg_%'
AND tablename NOT LIKE 'information_schema%';

-- 10. Test access to key tables
SELECT 'Access Test Results' as test_type;

-- Test auth.users access
SELECT 'auth.users' as table_name,
       CASE WHEN EXISTS (SELECT 1 FROM auth.users LIMIT 1) THEN 'ACCESSIBLE' ELSE 'NOT ACCESSIBLE' END as status;

-- Test customers table access
SELECT 'customers' as table_name,
       CASE WHEN EXISTS (SELECT 1 FROM customers LIMIT 1) THEN 'ACCESSIBLE' ELSE 'NOT ACCESSIBLE' END as status;

-- Test youtube_channels table access
SELECT 'youtube_channels' as table_name,
       CASE WHEN EXISTS (SELECT 1 FROM youtube_channels LIMIT 1) THEN 'ACCESSIBLE' ELSE 'NOT ACCESSIBLE' END as status;

-- Test articles table access
SELECT 'articles' as table_name,
       CASE WHEN EXISTS (SELECT 1 FROM articles LIMIT 1) THEN 'ACCESSIBLE' ELSE 'NOT ACCESSIBLE' END as status;

-- 11. Show current user count
SELECT 'User Count' as info_type,
       COUNT(*) as total_users,
       COUNT(CASE WHEN email_confirmed_at IS NOT NULL THEN 1 END) as confirmed_users
FROM auth.users;
