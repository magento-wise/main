-- Fix Owner Access for yacov@ygl.co.il Only
-- This script properly handles all required columns in owner_config table

-- Step 1: Check current owner configuration
SELECT 
    'CURRENT OWNER CONFIG' as step,
    (SELECT COUNT(*) FROM owner_config) as total_owners,
    (SELECT COUNT(*) FROM owner_config WHERE owner_user_id = (SELECT id FROM auth.users WHERE email = 'yacov@ygl.co.il')) as yacov_owner_count;

-- Step 2: Show all current owners
SELECT 
    'ALL CURRENT OWNERS' as step,
    oc.owner_user_id,
    u.email,
    oc.created_at
FROM owner_config oc
LEFT JOIN auth.users u ON oc.owner_user_id = u.id
ORDER BY oc.created_at DESC;

-- Step 3: Get yacov's user ID
SELECT 
    'YACOV USER INFO' as step,
    (SELECT id FROM auth.users WHERE email = 'yacov@ygl.co.il') as yacov_user_id,
    (SELECT email FROM auth.users WHERE email = 'yacov@ygl.co.il') as yacov_email;

-- Step 4: Remove ALL existing owner access (clean slate)
DELETE FROM owner_config;

-- Step 5: Grant owner access ONLY to yacov@ygl.co.il with all required columns
INSERT INTO owner_config (
    owner_user_id, 
    owner_name,
    owner_email,
    owner_role,
    status,
    permissions,
    created_at,
    updated_at
)
SELECT 
    (SELECT id FROM auth.users WHERE email = 'yacov@ygl.co.il'),
    'Yacov',
    'yacov@ygl.co.il',
    'owner',
    'active',
    '{"admin": true, "developer": true, "owner": true}',
    NOW(),
    NOW()
WHERE EXISTS (SELECT 1 FROM auth.users WHERE email = 'yacov@ygl.co.il');

-- Step 6: Verify the fix - only yacov should have access
SELECT 
    'OWNER ACCESS VERIFICATION' as step,
    (SELECT COUNT(*) FROM owner_config) as total_owners,
    (SELECT COUNT(*) FROM owner_config WHERE owner_user_id = (SELECT id FROM auth.users WHERE email = 'yacov@ygl.co.il')) as yacov_owner_count,
    CASE 
        WHEN (SELECT COUNT(*) FROM owner_config) = 1 
        AND (SELECT COUNT(*) FROM owner_config WHERE owner_user_id = (SELECT id FROM auth.users WHERE email = 'yacov@ygl.co.il')) = 1
        THEN '✅ Only yacov@ygl.co.il has owner access' 
        ELSE '❌ Owner access configuration failed' 
    END as status;

-- Step 7: Show final owner configuration
SELECT 
    'FINAL OWNER CONFIG' as step,
    oc.owner_user_id,
    oc.owner_name,
    oc.owner_email,
    oc.owner_role,
    oc.status,
    oc.created_at
FROM owner_config oc
ORDER BY oc.created_at DESC;
