-- Check and fix users
-- This will show us what users exist and create access for them

-- Step 1: Check what users exist in auth.users
SELECT 
    'Users in auth.users' as check_type,
    id,
    email,
    email_confirmed_at IS NOT NULL as email_confirmed,
    created_at
FROM auth.users
ORDER BY created_at DESC;

-- Step 2: Check what's in customers table
SELECT 
    'Customers table' as check_type,
    id,
    user_id,
    email,
    created_at
FROM customers
ORDER BY created_at DESC;

-- Step 3: Check what's in owner_config table
SELECT 
    'Owner config table' as check_type,
    id,
    owner_user_id,
    created_at
FROM owner_config
ORDER BY created_at DESC;

-- Step 4: Create access for all users in auth.users
DO $$
DECLARE
    user_record RECORD;
BEGIN
    FOR user_record IN 
        SELECT id, email FROM auth.users ORDER BY created_at DESC
    LOOP
        RAISE NOTICE 'Processing user: % (%)', user_record.email, user_record.id;
        
        -- Create customer record
        INSERT INTO customers (user_id, email, created_at, updated_at)
        VALUES (user_record.id, user_record.email, NOW(), NOW())
        ON CONFLICT (email) DO NOTHING;
        
        -- Create owner access
        INSERT INTO owner_config (owner_user_id, created_at, updated_at)
        VALUES (user_record.id, NOW(), NOW())
        ON CONFLICT (owner_user_id) DO NOTHING;
        
        -- Ensure email is confirmed
        UPDATE auth.users
        SET email_confirmed_at = COALESCE(email_confirmed_at, NOW())
        WHERE id = user_record.id;
        
        RAISE NOTICE 'Access created for user: %', user_record.email;
    END LOOP;
END $$;

-- Step 5: Show final results
SELECT 
    'Final results' as check_type,
    (SELECT COUNT(*) FROM auth.users) as total_users,
    (SELECT COUNT(*) FROM customers) as total_customers,
    (SELECT COUNT(*) FROM owner_config) as total_owner_access;

-- Step 6: Show all customer records after fix
SELECT 
    'Customer records after fix' as check_type,
    id,
    user_id,
    email,
    created_at
FROM customers
ORDER BY created_at DESC;

-- Step 7: Show all owner config records after fix
SELECT 
    'Owner config records after fix' as check_type,
    id,
    owner_user_id,
    created_at
FROM owner_config
ORDER BY created_at DESC;
