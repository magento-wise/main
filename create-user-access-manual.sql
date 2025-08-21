-- Create user access manually
-- This will create customer and owner records for a specific user

-- Step 1: Show all users in auth.users
SELECT 
    'All users in auth.users' as check_type,
    id,
    email,
    email_confirmed_at IS NOT NULL as email_confirmed,
    created_at
FROM auth.users
ORDER BY created_at DESC;

-- Step 2: Create customer and owner records for the first user found
DO $$
DECLARE
    user_record RECORD;
BEGIN
    -- Get the first user from auth.users
    SELECT id, email INTO user_record
    FROM auth.users
    ORDER BY created_at DESC
    LIMIT 1;
    
    IF user_record.id IS NOT NULL THEN
        RAISE NOTICE 'Setting up access for user: % (%)', user_record.email, user_record.id;
        
        -- Create customer record
        INSERT INTO customers (user_id, email, created_at, updated_at)
        VALUES (user_record.id, user_record.email, NOW(), NOW())
        ON CONFLICT (email) DO NOTHING;
        
        RAISE NOTICE 'Customer record created/updated for %', user_record.email;
        
        -- Create owner access
        INSERT INTO owner_config (owner_user_id, created_at, updated_at)
        VALUES (user_record.id, NOW(), NOW())
        ON CONFLICT (owner_user_id) DO NOTHING;
        
        RAISE NOTICE 'Owner access created/updated for %', user_record.email;
        
        -- Ensure email is confirmed
        UPDATE auth.users
        SET email_confirmed_at = COALESCE(email_confirmed_at, NOW())
        WHERE id = user_record.id;
        
        RAISE NOTICE 'Email confirmation updated for %', user_record.email;
        
    ELSE
        RAISE NOTICE 'No users found in auth.users';
    END IF;
END $$;

-- Step 3: Show final status
SELECT 
    'User access setup completed' as check_type,
    (SELECT COUNT(*) FROM customers) as total_customers,
    (SELECT COUNT(*) FROM owner_config) as total_owner_access;

-- Step 4: Show all customer records
SELECT 
    'All customer records' as check_type,
    id,
    user_id,
    email,
    created_at
FROM customers
ORDER BY created_at DESC;

-- Step 5: Show all owner config records
SELECT 
    'All owner config records' as check_type,
    id,
    owner_user_id,
    created_at
FROM owner_config
ORDER BY created_at DESC;

-- Step 6: Show system status
SELECT 
    'SYSTEM STATUS' as check_type,
    CASE 
        WHEN (SELECT COUNT(*) FROM customers) > 0 
        AND (SELECT COUNT(*) FROM owner_config) > 0
        AND (SELECT COUNT(*) FROM system_config) > 0
        THEN '✅ SYSTEM READY - You can now log in and use the application'
        ELSE '❌ SYSTEM INCOMPLETE - Some components are missing'
    END as status;
