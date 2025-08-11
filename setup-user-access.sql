-- Setup user access manually
-- This will create customer and owner records for the current user

-- Step 1: Check current user
SELECT 
    'Current user check' as check_type,
    auth.uid() as user_id,
    auth.email() as user_email;

-- Step 2: Show all users in auth.users
SELECT 
    'All users in auth.users' as check_type,
    id,
    email,
    email_confirmed_at IS NOT NULL as email_confirmed,
    created_at
FROM auth.users
ORDER BY created_at DESC;

-- Step 3: Create customer record for current user
DO $$
DECLARE
    current_user_id UUID;
    current_user_email TEXT;
BEGIN
    current_user_id := auth.uid();
    current_user_email := auth.email();
    
    IF current_user_id IS NOT NULL THEN
        RAISE NOTICE 'Setting up access for user: % (%)', current_user_email, current_user_id;
        
        -- Create customer record
        INSERT INTO customers (user_id, email, created_at, updated_at)
        VALUES (current_user_id, current_user_email, NOW(), NOW())
        ON CONFLICT (email) DO NOTHING;
        
        RAISE NOTICE 'Customer record created/updated for %', current_user_email;
        
        -- Create owner access
        INSERT INTO owner_config (owner_user_id, created_at, updated_at)
        VALUES (current_user_id, NOW(), NOW())
        ON CONFLICT (owner_user_id) DO NOTHING;
        
        RAISE NOTICE 'Owner access created/updated for %', current_user_email;
        
        -- Ensure email is confirmed
        UPDATE auth.users
        SET email_confirmed_at = COALESCE(email_confirmed_at, NOW())
        WHERE id = current_user_id;
        
        RAISE NOTICE 'Email confirmation updated for %', current_user_email;
        
    ELSE
        RAISE NOTICE 'No user logged in - please log in first';
    END IF;
END $$;

-- Step 4: Show final status
SELECT 
    'Final user access status' as check_type,
    auth.email() as user_email,
    (SELECT COUNT(*) FROM customers WHERE user_id = auth.uid()) as customer_exists,
    (SELECT COUNT(*) FROM owner_config WHERE owner_user_id = auth.uid()) as owner_access_exists,
    (SELECT email_confirmed_at IS NOT NULL FROM auth.users WHERE id = auth.uid()) as email_confirmed;

-- Step 5: Show all customer records
SELECT 
    'All customer records' as check_type,
    id,
    user_id,
    email,
    created_at
FROM customers
ORDER BY created_at DESC;

-- Step 6: Show all owner config records
SELECT 
    'All owner config records' as check_type,
    id,
    owner_user_id,
    created_at
FROM owner_config
ORDER BY created_at DESC;
