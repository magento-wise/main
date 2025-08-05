-- 🔍 CHECK YOUTUBE CHANNELS TABLE SCHEMA
-- Verify if user_id column exists

-- Step 1: Check table structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'youtube_channels' 
    AND table_schema = 'public'
ORDER BY ordinal_position;

-- Step 2: Check if user_id column exists
SELECT 
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_name = 'youtube_channels' 
                AND column_name = 'user_id'
                AND table_schema = 'public'
        ) THEN '✅ user_id column EXISTS'
        ELSE '❌ user_id column MISSING'
    END as user_id_status;

-- Step 3: Check sample data with both customer_id and user_id (if exists)
SELECT 
    '📊 SAMPLE YOUTUBE CHANNELS DATA' as section,
    channel_name,
    customer_id,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_name = 'youtube_channels' 
                AND column_name = 'user_id'
        ) THEN 'user_id column exists'
        ELSE 'user_id column missing'
    END as user_id_info
FROM youtube_channels 
LIMIT 5;