-- Clean Owner Access Fix for yacov@ygl.co.il
-- Simple script to grant owner access only to yacov@ygl.co.il

-- Step 1: Check current state
SELECT 'CURRENT STATE' as step, COUNT(*) as total_owners FROM owner_config;

-- Step 2: Show current owners
SELECT 'CURRENT OWNERS' as step, owner_user_id, created_at FROM owner_config;

-- Step 3: Get yacov's user ID
SELECT 'YACOV USER ID' as step, id as user_id, email FROM auth.users WHERE email = 'yacov@ygl.co.il';

-- Step 4: Clear all existing owner access
DELETE FROM owner_config;

-- Step 5: Add yacov as owner (using direct values)
INSERT INTO owner_config (owner_user_id, created_at)
SELECT id, NOW() 
FROM auth.users 
WHERE email = 'yacov@ygl.co.il';

-- Step 6: Verify the result
SELECT 'VERIFICATION' as step, COUNT(*) as total_owners FROM owner_config;

-- Step 7: Show final result
SELECT 'FINAL RESULT' as step, owner_user_id, created_at FROM owner_config;
