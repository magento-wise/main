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

-- After we see the structure, we can create proper queries based on actual columns
