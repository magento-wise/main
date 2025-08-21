-- Check YouTube API Keys Table Actual Structure
-- This will show us exactly what columns exist in the table

-- Step 1: Check if table exists
SELECT 'TABLE EXISTENCE' as check_type, 
       EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'youtube_api_keys') as table_exists;

-- Step 2: Show all columns in the table
SELECT 'TABLE STRUCTURE' as check_type, 
       column_name, 
       data_type, 
       is_nullable, 
       column_default 
FROM information_schema.columns 
WHERE table_schema = 'public' AND table_name = 'youtube_api_keys' 
ORDER BY ordinal_position;

-- Step 3: Show sample data (first 3 rows)
SELECT 'SAMPLE DATA' as check_type, * FROM youtube_api_keys LIMIT 3;

-- Step 4: Count total keys
SELECT 'TOTAL KEYS' as check_type, COUNT(*) as total_keys FROM youtube_api_keys;

-- Step 5: Check for valid format keys (AIza...)
SELECT 'VALID FORMAT KEYS' as check_type, 
       COUNT(*) as valid_format_keys 
FROM youtube_api_keys 
WHERE api_key LIKE 'AIza%';

-- Step 6: Show what columns we can use for filtering
SELECT 'COLUMN ANALYSIS' as check_type,
       CASE 
         WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'youtube_api_keys' AND column_name = 'is_active') 
         THEN 'is_active column EXISTS' 
         ELSE 'is_active column DOES NOT EXIST' 
       END as is_active_status,
       CASE 
         WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'youtube_api_keys' AND column_name = 'status') 
         THEN 'status column EXISTS' 
         ELSE 'status column DOES NOT EXIST' 
       END as status_status,
       CASE 
         WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'youtube_api_keys' AND column_name = 'last_used_at') 
         THEN 'last_used_at column EXISTS' 
         ELSE 'last_used_at column DOES NOT EXIST' 
       END as last_used_at_status;
