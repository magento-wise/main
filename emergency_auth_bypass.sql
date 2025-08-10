-- Emergency Authentication Bypass
-- WARNING: This is for testing only - use with caution

-- 1. Temporarily disable all RLS policies
DO $$
DECLARE
    table_record RECORD;
BEGIN
    FOR table_record IN 
        SELECT schemaname, tablename 
        FROM pg_tables 
        WHERE schemaname IN ('public', 'auth')
        AND rowsecurity = true
        AND tablename NOT LIKE 'pg_%'
    LOOP
        BEGIN
            EXECUTE format('ALTER TABLE %I.%I DISABLE ROW LEVEL SECURITY', table_record.schemaname, table_record.tablename);
            RAISE NOTICE 'Disabled RLS on %.%', table_record.schemaname, table_record.tablename;
        EXCEPTION WHEN OTHERS THEN
            RAISE NOTICE 'Error disabling RLS on %.%: %', table_record.schemaname, table_record.tablename, SQLERRM;
        END;
    END LOOP;
END $$;

-- 2. Grant full access to service role
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA auth TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA auth TO service_role;

-- 3. Grant full access to authenticated users
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- 4. Check current user status
SELECT 'Current auth status' as status_type,
       COUNT(*) as total_users,
       COUNT(CASE WHEN email_confirmed_at IS NOT NULL THEN 1 END) as confirmed_users,
       COUNT(CASE WHEN last_sign_in_at IS NOT NULL THEN 1 END) as active_users
FROM auth.users;

-- 5. Show recent users
SELECT 'Recent users' as info_type,
       email,
       created_at,
       email_confirmed_at,
       last_sign_in_at
FROM auth.users
ORDER BY created_at DESC
LIMIT 10;
