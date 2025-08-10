-- Check Users and Fix Authentication Issues
-- This script checks existing users and provides fixes

-- 1. Check all users in the system
SELECT 'All Users' as info_type,
       id,
       email,
       created_at,
       email_confirmed_at,
       last_sign_in_at,
       CASE WHEN email_confirmed_at IS NOT NULL THEN 'CONFIRMED' ELSE 'UNCONFIRMED' END as status
FROM auth.users
ORDER BY created_at DESC;

-- 2. Check if any users exist at all
SELECT 'User Count' as info_type,
       COUNT(*) as total_users,
       CASE WHEN COUNT(*) = 0 THEN 'NO USERS - NEED TO CREATE ONE' ELSE 'USERS EXIST' END as action_needed
FROM auth.users;

-- 3. Check RLS status on auth tables
SELECT 'Auth Tables RLS Status' as info_type,
       schemaname,
       tablename,
       CASE WHEN rowsecurity THEN 'ENABLED (PROBLEM!)' ELSE 'DISABLED (GOOD)' END as rls_status
FROM pg_tables 
WHERE schemaname = 'auth'
AND tablename NOT LIKE 'pg_%'
ORDER BY tablename;

-- 4. Emergency fix: Disable RLS on ALL auth tables
DO $$
DECLARE
    table_record RECORD;
BEGIN
    RAISE NOTICE 'Emergency fix: Disabling RLS on ALL auth tables...';
    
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

-- 5. Grant ALL permissions to service_role for auth
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA auth TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA auth TO service_role;
GRANT ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA auth TO service_role;

-- 6. Grant select permissions to authenticated users for auth
GRANT SELECT ON ALL TABLES IN SCHEMA auth TO authenticated;

-- 7. Create a test user if no users exist
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM auth.users LIMIT 1) THEN
        RAISE NOTICE 'No users found. Creating a test user...';
        
        -- Insert a test user directly into auth.users
        INSERT INTO auth.users (
            id,
            email,
            encrypted_password,
            email_confirmed_at,
            created_at,
            updated_at,
            raw_user_meta_data,
            aud,
            role
        ) VALUES (
            gen_random_uuid(),
            'admin@authorityrank.com',
            crypt('admin123', gen_salt('bf')),
            NOW(),
            NOW(),
            NOW(),
            '{"full_name": "Admin User"}',
            'authenticated',
            'authenticated'
        );
        
        RAISE NOTICE 'Test user created: admin@authorityrank.com / admin123';
    ELSE
        RAISE NOTICE 'Users already exist in the system.';
    END IF;
END $$;

-- 8. Verify the fix
SELECT 'Verification' as info_type,
       COUNT(*) as total_users,
       COUNT(CASE WHEN email_confirmed_at IS NOT NULL THEN 1 END) as confirmed_users
FROM auth.users;

-- 9. Show final user list
SELECT 'Final User List' as info_type,
       email,
       CASE WHEN email_confirmed_at IS NOT NULL THEN 'CONFIRMED' ELSE 'UNCONFIRMED' END as status,
       created_at
FROM auth.users
ORDER BY created_at DESC;
