-- Fix current user access
-- This will check who you're logged in as and fix their access

-- Check current user (you need to be logged in for this to work)
SELECT 
    'Current user check' as check_type,
    auth.uid() as current_user_id,
    auth.email() as current_user_email;

-- Check if current user exists in auth.users
SELECT 
    'Current user in auth.users' as check_type,
    id,
    email,
    email_confirmed_at IS NOT NULL as email_confirmed,
    created_at
FROM auth.users 
WHERE id = auth.uid();

-- Check if current user has customer record
SELECT 
    'Current user customer record' as check_type,
    id,
    user_id,
    email,
    created_at
FROM customers 
WHERE user_id = auth.uid();

-- Check if current user has owner access
SELECT 
    'Current user owner access' as check_type,
    id,
    owner_user_id,
    created_at
FROM owner_config 
WHERE owner_user_id = auth.uid();

-- Fix current user access
DO $$
DECLARE
    current_user_id UUID;
    current_user_email TEXT;
BEGIN
    -- Get current user info
    current_user_id := auth.uid();
    current_user_email := auth.email();
    
    IF current_user_id IS NOT NULL THEN
        RAISE NOTICE 'Current user: % (%)', current_user_email, current_user_id;
        
        -- Ensure customer record exists
        IF NOT EXISTS (SELECT 1 FROM customers WHERE user_id = current_user_id) THEN
            INSERT INTO customers (user_id, email, created_at, updated_at)
            VALUES (current_user_id, current_user_email, NOW(), NOW());
            RAISE NOTICE 'Customer record created for %', current_user_email;
        ELSE
            RAISE NOTICE 'Customer record already exists for %', current_user_email;
        END IF;
        
        -- Ensure owner access exists
        IF NOT EXISTS (SELECT 1 FROM owner_config WHERE owner_user_id = current_user_id) THEN
            INSERT INTO owner_config (owner_user_id, created_at, updated_at)
            VALUES (current_user_id, NOW(), NOW());
            RAISE NOTICE 'Owner access created for %', current_user_email;
        ELSE
            RAISE NOTICE 'Owner access already exists for %', current_user_email;
        END IF;
        
        -- Ensure email is confirmed
        UPDATE auth.users
        SET email_confirmed_at = COALESCE(email_confirmed_at, NOW())
        WHERE id = current_user_id;
        RAISE NOTICE 'Email confirmation updated for %', current_user_email;
        
    ELSE
        RAISE NOTICE 'No user logged in - please log in first';
    END IF;
END $$;

-- Show final status
SELECT 
    'Final status' as check_type,
    (SELECT COUNT(*) FROM customers WHERE user_id = auth.uid()) as customer_exists,
    (SELECT COUNT(*) FROM owner_config WHERE owner_user_id = auth.uid()) as owner_access_exists,
    (SELECT email_confirmed_at IS NOT NULL FROM auth.users WHERE id = auth.uid()) as email_confirmed;
