-- Database restoration script from yesterday's backup
-- This will restore all tables, data, and configurations

-- First, let's check what we're working with
SELECT 'Starting database restoration...' as status;

-- Check current database state
SELECT 
    schemaname,
    tablename,
    tableowner
FROM pg_tables 
WHERE schemaname = 'public'
ORDER BY tablename;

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
