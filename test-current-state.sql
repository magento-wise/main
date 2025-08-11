-- Test Current State
-- This script checks what exists without relying on functions

-- Step 1: Check what tables exist
SELECT 
    'EXISTING TABLES' as step,
    table_name,
    table_type
FROM information_schema.tables 
WHERE table_schema = 'public'
ORDER BY table_name;

-- Step 2: Check auth.users
SELECT 
    'AUTH USERS' as step,
    COUNT(*) as user_count
FROM auth.users;

-- Step 3: Check if customers table exists and has data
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

-- Step 4: Check if youtube_channels table exists and has data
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

-- Step 5: Check if custom_instructions table exists and has data
SELECT 
    'CUSTOM_INSTRUCTIONS STATUS' as step,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'custom_instructions') 
        THEN 'Table exists'
        ELSE 'Table does not exist'
    END as table_status,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'custom_instructions')
        THEN (SELECT COUNT(*) FROM custom_instructions)::text
        ELSE 'N/A'
    END as record_count;

-- Step 6: Show auth users (if any exist)
SELECT 
    'AUTH USERS DATA' as step,
    email,
    created_at,
    email_confirmed_at
FROM auth.users 
ORDER BY email;

-- Step 7: Show customers data (if table exists and has data)
SELECT 
    'CUSTOMERS DATA' as step,
    email,
    full_name,
    company_name,
    plan,
    created_at
FROM customers 
ORDER BY email;

-- Step 8: Show youtube channels data (if table exists and has data)
SELECT 
    'YOUTUBE CHANNELS DATA' as step,
    channel_id,
    channel_name,
    channel_url,
    active_status,
    created_at
FROM youtube_channels 
ORDER BY created_at;

-- Step 9: Show custom instructions data (if table exists and has data)
SELECT 
    'CUSTOM INSTRUCTIONS DATA' as step,
    instruction_type,
    instruction_content,
    is_active,
    created_at
FROM custom_instructions 
ORDER BY instruction_type;
