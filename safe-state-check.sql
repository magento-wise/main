-- Safe State Check
-- This script checks what exists without failing on missing tables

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

-- Step 3: Check if customers table exists and has data (safe way)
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

-- Step 4: Check if youtube_channels table exists and has data (safe way)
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

-- Step 5: Check if custom_instructions table exists and has data (safe way)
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

-- Step 7: Show customers data (only if table exists)
SELECT 
    'CUSTOMERS DATA' as step,
    email,
    full_name,
    company_name,
    plan,
    created_at
FROM customers 
WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'customers')
ORDER BY email;

-- Step 8: Show youtube channels data (only if table exists)
SELECT 
    'YOUTUBE CHANNELS DATA' as step,
    channel_id,
    channel_name,
    channel_url,
    active_status,
    created_at
FROM youtube_channels 
WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'youtube_channels')
ORDER BY created_at;

-- Step 9: Show custom instructions data (only if table exists)
SELECT 
    'CUSTOM INSTRUCTIONS DATA' as step,
    instruction_type,
    instruction_content,
    is_active,
    created_at
FROM custom_instructions 
WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'custom_instructions')
ORDER BY instruction_type;

-- Step 10: Summary
SELECT 
    'SUMMARY' as step,
    (SELECT COUNT(*) FROM auth.users) as auth_users_count,
    (SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public') as public_tables_count,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'customers') 
        THEN 'Customers table exists'
        ELSE 'Customers table missing'
    END as customers_status,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'youtube_channels') 
        THEN 'YouTube channels table exists'
        ELSE 'YouTube channels table missing'
    END as youtube_channels_status,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'custom_instructions') 
        THEN 'Custom instructions table exists'
        ELSE 'Custom instructions table missing'
    END as custom_instructions_status;
