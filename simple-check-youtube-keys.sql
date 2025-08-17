-- Simple YouTube API Keys Check
-- Run this in Supabase SQL Editor

-- Check table structure
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'youtube_api_keys'
ORDER BY ordinal_position;

-- Check total keys
SELECT COUNT(*) as total_keys
FROM youtube_api_keys;

-- Check valid format keys
SELECT COUNT(*) as valid_format_keys
FROM youtube_api_keys
WHERE api_key LIKE 'AIza%';

-- Show sample data
SELECT id, LEFT(api_key, 10) || '...' as key_preview, created_at
FROM youtube_api_keys
WHERE api_key LIKE 'AIza%'
ORDER BY created_at DESC
LIMIT 5;
