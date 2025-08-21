-- Debug Cron Execution Table
-- Let's check what's happening with the table creation

-- 1. Check if the table exists
SELECT 'TABLE EXISTS CHECK' as check_type,
       EXISTS (
         SELECT FROM information_schema.tables 
         WHERE table_schema = 'public' 
         AND table_name = 'cron_execution_log'
       ) as table_exists;

-- 2. If table exists, check its structure
SELECT 'TABLE STRUCTURE' as check_type,
       column_name,
       data_type,
       is_nullable,
       column_default
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'cron_execution_log'
ORDER BY ordinal_position;

-- 3. Check if there are any existing records
SELECT 'EXISTING RECORDS' as check_type,
       COUNT(*) as record_count
FROM public.cron_execution_log;

-- 4. Show sample data if any exists
SELECT 'SAMPLE DATA' as check_type,
       *
FROM public.cron_execution_log
LIMIT 3;
