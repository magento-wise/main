-- Check Existing Data
-- This script checks what data exists before making any changes

-- Step 1: Check what tables exist
SELECT 
    'EXISTING TABLES' as step,
    table_name,
    table_type
FROM information_schema.tables 
WHERE table_schema = 'public'
ORDER BY table_name;

-- Step 2: Check if youtube_channels table exists and has data
SELECT 
    'YOUTUBE_CHANNELS STATUS' as step,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'youtube_channels') 
        THEN 'Table exists'
        ELSE 'Table does not exist'
    END as table_status,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'youtube_channels')
        THEN (SELECT COUNT(*) FROM youtube_channels)::text
        ELSE 'N/A'
    END as record_count;

-- Step 3: Check if customers table has data
SELECT 
    'CUSTOMERS STATUS' as step,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'customers') 
        THEN 'Table exists'
        ELSE 'Table does not exist'
    END as table_status,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'customers')
        THEN (SELECT COUNT(*) FROM customers)::text
        ELSE 'N/A'
    END as record_count;

-- Step 4: Check if articles table exists and has data
SELECT 
    'ARTICLES STATUS' as step,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'articles') 
        THEN 'Table exists'
        ELSE 'Table does not exist'
    END as table_status,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'articles')
        THEN (SELECT COUNT(*) FROM articles)::text
        ELSE 'N/A'
    END as record_count;

-- Step 5: Check all existing data in youtube_channels (if table exists)
SELECT 
    'YOUTUBE_CHANNELS DATA' as step,
    id,
    channel_name,
    channel_url,
    active_status,
    created_at
FROM youtube_channels 
ORDER BY created_at DESC
LIMIT 10;

-- Step 6: Check all existing data in customers (if table exists)
SELECT 
    'CUSTOMERS DATA' as step,
    id,
    email,
    full_name,
    company_name,
    plan,
    created_at
FROM customers 
ORDER BY created_at DESC
LIMIT 10;

-- Step 7: Check all existing data in articles (if table exists)
SELECT 
    'ARTICLES DATA' as step,
    id,
    title,
    status,
    created_at
FROM articles 
ORDER BY created_at DESC
LIMIT 10;

-- Step 8: Check if there are any backup tables
SELECT 
    'BACKUP TABLES' as step,
    table_name
FROM information_schema.tables 
WHERE table_schema = 'public'
AND table_name LIKE '%backup%' OR table_name LIKE '%old%' OR table_name LIKE '%temp%'
ORDER BY table_name;
