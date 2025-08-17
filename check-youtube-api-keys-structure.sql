-- Check YouTube API Keys Table Structure
-- Let's see what columns actually exist

-- 1. Check table structure
SELECT 'TABLE STRUCTURE' as check_type,
       column_name,
       data_type,
       is_nullable,
       column_default
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'youtube_api_keys'
ORDER BY ordinal_position;

-- 2. Show sample data
SELECT 'SAMPLE DATA' as check_type,
       *
FROM youtube_api_keys
LIMIT 3;

-- 3. Check total keys
SELECT 'TOTAL KEYS' as check_type,
       COUNT(*) as total_keys
FROM youtube_api_keys;

-- 4. Check valid format keys
SELECT 'VALID FORMAT KEYS' as check_type,
       COUNT(*) as valid_format_keys
FROM youtube_api_keys
WHERE api_key LIKE 'AIza%';

-- 5. Show sample valid keys (masked)
SELECT 'SAMPLE VALID KEYS' as check_type,
       id,
       LEFT(api_key, 10) || '...' as key_preview,
       created_at
FROM youtube_api_keys
WHERE api_key LIKE 'AIza%'
ORDER BY created_at DESC
LIMIT 5;
