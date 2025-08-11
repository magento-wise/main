-- Check owner_config table structure
-- This script shows the actual columns in the owner_config table

-- Step 1: Check table structure
SELECT 
    'OWNER_CONFIG TABLE STRUCTURE' as step,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'owner_config' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Step 2: Check current data
SELECT 
    'CURRENT OWNER_CONFIG DATA' as step,
    *
FROM owner_config
LIMIT 5;

-- Step 3: Check if yacov exists in auth.users
SELECT 
    'YACOV USER CHECK' as step,
    (SELECT id FROM auth.users WHERE email = 'yacov@ygl.co.il') as yacov_user_id,
    (SELECT email FROM auth.users WHERE email = 'yacov@ygl.co.il') as yacov_email,
    CASE 
        WHEN EXISTS (SELECT 1 FROM auth.users WHERE email = 'yacov@ygl.co.il') 
        THEN '✅ yacov@ygl.co.il exists' 
        ELSE '❌ yacov@ygl.co.il not found' 
    END as status;
