-- Fix user authentication after database restoration
-- This script will ensure yacov@ygl.co.il can log in properly

-- Step 1: Check current state of auth.users
SELECT 
    'Current auth.users state' as step,
    id,
    email,
    email_confirmed_at IS NOT NULL as email_confirmed,
    created_at,
    last_sign_in_at
FROM auth.users 
WHERE email = 'yacov@ygl.co.il';

-- Step 2: Check customers table
SELECT 
    'Current customers state' as step,
    id,
    user_id,
    email,
    created_at
FROM customers 
WHERE email = 'yacov@ygl.co.il';

-- Step 3: Fix user authentication issues
DO $$
DECLARE
    user_id UUID;
    customer_id UUID;
BEGIN
    -- Get user ID from auth.users
    SELECT id INTO user_id
    FROM auth.users
    WHERE email = 'yacov@ygl.co.il';

    -- Get customer ID
    SELECT id INTO customer_id
    FROM customers
    WHERE email = 'yacov@ygl.co.il';

    -- If user exists in auth.users, ensure email is confirmed
    IF user_id IS NOT NULL THEN
        RAISE NOTICE 'User found in auth.users with ID: %', user_id;
        
        -- Ensure email is confirmed
        UPDATE auth.users
        SET email_confirmed_at = COALESCE(email_confirmed_at, NOW())
        WHERE id = user_id;
        
        RAISE NOTICE 'Email confirmation updated';
        
        -- Ensure customer record exists and is linked
        IF customer_id IS NULL THEN
            RAISE NOTICE 'Creating missing customer record';
            
            INSERT INTO customers (user_id, email, created_at, updated_at)
            VALUES (user_id, 'yacov@ygl.co.il', NOW(), NOW());
            
            RAISE NOTICE 'Customer record created';
        ELSE
            RAISE NOTICE 'Customer record exists with ID: %', customer_id;
            
            -- Ensure user_id is properly linked
            UPDATE customers
            SET user_id = user_id, updated_at = NOW()
            WHERE id = customer_id AND (user_id IS NULL OR user_id != user_id);
            
            RAISE NOTICE 'Customer user_id link updated';
        END IF;
    ELSE
        RAISE NOTICE 'User not found in auth.users - this is the root cause';
        
        -- Check if they exist in customers table
        IF customer_id IS NOT NULL THEN
            RAISE NOTICE 'User exists in customers but not in auth.users - data inconsistency';
        ELSE
            RAISE NOTICE 'User does not exist in either table - account may be lost';
        END IF;
    END IF;
END $$;

-- Step 4: Verify the fix
SELECT 
    'Verification - auth.users' as table_name,
    id,
    email,
    email_confirmed_at IS NOT NULL as email_confirmed,
    created_at
FROM auth.users
WHERE email = 'yacov@ygl.co.il'

UNION ALL

SELECT 
    'Verification - customers' as table_name,
    id::text,
    email,
    user_id IS NOT NULL as has_user_id,
    created_at
FROM customers
WHERE email = 'yacov@ygl.co.il';

-- Step 5: Grant necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- Step 6: Check owner access
SELECT 
    'Owner access check' as step,
    owner_user_id,
    created_at
FROM owner_config 
WHERE owner_user_id = (SELECT id FROM auth.users WHERE email = 'yacov@ygl.co.il');

-- Step 7: Ensure owner access exists
INSERT INTO owner_config (owner_user_id, created_at, updated_at)
SELECT 
    id,
    NOW(),
    NOW()
FROM auth.users 
WHERE email = 'yacov@ygl.co.il'
AND NOT EXISTS (
    SELECT 1 FROM owner_config 
    WHERE owner_user_id = auth.users.id
);

SELECT 'Database restoration user fix completed' as status;
