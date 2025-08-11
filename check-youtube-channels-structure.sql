-- Check the actual structure of youtube_channels table
-- This will show us what columns actually exist

SELECT 
    'YOUTUBE_CHANNELS TABLE STRUCTURE' as check_type,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'youtube_channels' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Also check if the table exists
SELECT 
    'TABLE EXISTENCE CHECK' as check_type,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.tables 
            WHERE table_name = 'youtube_channels' 
            AND table_schema = 'public'
        ) THEN '✅ youtube_channels table exists'
        ELSE '❌ youtube_channels table does not exist'
    END as table_status;
