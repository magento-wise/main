-- Check if platform_api_keys table exists and show its structure
-- This will help verify if the table mentioned in YouTube Diagnostics exists

-- Check if table exists
SELECT 
    schemaname,
    tablename,
    tableowner
FROM pg_tables 
WHERE tablename = 'platform_api_keys';

-- If table exists, show its structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'platform_api_keys' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Check for any related tables with similar names
SELECT 
    schemaname,
    tablename
FROM pg_tables 
WHERE tablename LIKE '%api%' 
OR tablename LIKE '%key%'
ORDER BY tablename;

-- Check if there are any YouTube-related tables
SELECT 
    schemaname,
    tablename
FROM pg_tables 
WHERE tablename LIKE '%youtube%'
ORDER BY tablename;
