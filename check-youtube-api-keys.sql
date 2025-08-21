-- Check YouTube API Keys Status
-- This script will help diagnose the channel validation issue

-- First, let's see what columns actually exist in youtube_api_keys table
SELECT 'YOUTUBE API KEYS TABLE STRUCTURE' as check_type,
       column_name,
       data_type,
       is_nullable
FROM information_schema.columns
WHERE table_name = 'youtube_api_keys'
ORDER BY ordinal_position;

-- Show sample data to understand the structure
SELECT 'SAMPLE DATA' as check_type,
       *
FROM youtube_api_keys
LIMIT 3;

-- Check total count
SELECT 'TOTAL API KEYS' as check_type,
       COUNT(*) as total_keys
FROM youtube_api_keys;

-- Check API key format validity
SELECT 'API KEY FORMAT ANALYSIS' as check_type,
       COUNT(*) as total_keys,
       COUNT(*) FILTER (WHERE api_key LIKE 'AIza%') as valid_format_keys,
       COUNT(*) FILTER (WHERE api_key NOT LIKE 'AIza%') as invalid_format_keys
FROM youtube_api_keys;

-- Show keys with valid format (AIza...)
SELECT 'VALID FORMAT KEYS' as check_type,
       id,
       LEFT(api_key, 10) || '...' as key_preview,
       created_at
FROM youtube_api_keys
WHERE api_key LIKE 'AIza%'
ORDER BY created_at DESC
LIMIT 10;

-- Check if there are any status-related columns
SELECT 'COLUMNS CONTAINING STATUS' as check_type,
       column_name
FROM information_schema.columns
WHERE table_name = 'youtube_api_keys'
  AND (column_name ILIKE '%status%' OR column_name ILIKE '%active%' OR column_name ILIKE '%enabled%');

-- Check for any boolean columns that might indicate active status
SELECT 'BOOLEAN COLUMNS' as check_type,
       column_name,
       data_type
FROM information_schema.columns
WHERE table_name = 'youtube_api_keys'
  AND data_type = 'boolean';
