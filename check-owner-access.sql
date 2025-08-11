-- Check and Fix Owner Access
-- This script checks if the current user has owner access and fixes it if needed

-- Step 1: Check current owner configuration
SELECT 
    'CURRENT OWNER CONFIG' as step,
    (SELECT COUNT(*) FROM owner_config) as total_owners,
    (SELECT COUNT(*) FROM owner_config WHERE owner_user_id = auth.uid()) as current_user_owner_count;

-- Step 2: Check if current user exists in auth.users
SELECT 
    'CURRENT USER INFO' as step,
    auth.uid() as current_user_id,
    (SELECT email FROM auth.users WHERE id = auth.uid()) as current_user_email;

-- Step 3: Check if owner_config table exists and has data
SELECT 
    'OWNER CONFIG TABLE STATUS' as step,
    EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'owner_config') as table_exists,
    (SELECT COUNT(*) FROM owner_config) as total_entries;

-- Step 4: Show all current owners
SELECT 
    'ALL CURRENT OWNERS' as step,
    oc.owner_user_id,
    u.email,
    oc.created_at
FROM owner_config oc
LEFT JOIN auth.users u ON oc.owner_user_id = u.id
ORDER BY oc.created_at DESC;

-- Step 5: Add current user as owner if not already present
INSERT INTO owner_config (owner_user_id, created_at)
SELECT 
    auth.uid(),
    NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM owner_config WHERE owner_user_id = auth.uid()
);

-- Step 6: Verify the fix
SELECT 
    'OWNER ACCESS FIXED' as step,
    (SELECT COUNT(*) FROM owner_config WHERE owner_user_id = auth.uid()) as current_user_owner_count,
    CASE 
        WHEN (SELECT COUNT(*) FROM owner_config WHERE owner_user_id = auth.uid()) > 0 
        THEN '✅ Owner access granted' 
        ELSE '❌ Owner access failed' 
    END as status;
