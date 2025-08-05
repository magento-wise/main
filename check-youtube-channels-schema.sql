-- 🔍 CHECK ACTUAL YOUTUBE_CHANNELS TABLE STRUCTURE
-- Run this to see the real table schema

-- 1. Check table structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'youtube_channels' 
    AND table_schema = 'public'
ORDER BY ordinal_position;

-- 2. Check if table exists at all
SELECT 
    table_name,
    table_schema
FROM information_schema.tables 
WHERE table_name = 'youtube_channels';

-- 3. Check constraints
SELECT 
    constraint_name,
    constraint_type
FROM information_schema.table_constraints 
WHERE table_name = 'youtube_channels' 
    AND table_schema = 'public';

-- 4. Try to see sample data (if any exists)
SELECT COUNT(*) as total_channels FROM youtube_channels;

-- 5. If customer_id exists, check data with that
SELECT 
    id,
    channel_name,
    customer_id,
    active_status,
    created_at
FROM youtube_channels 
ORDER BY created_at DESC 
LIMIT 3;