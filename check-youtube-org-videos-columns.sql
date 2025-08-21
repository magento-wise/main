-- Check what columns actually exist in youtube_org_videos table
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'youtube_org_videos'
ORDER BY ordinal_position;

-- Show sample data to understand the structure
SELECT *
FROM youtube_org_videos
LIMIT 3;
