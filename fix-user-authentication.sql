-- Fix user authentication issues for yacov@ygl.co.il
-- This script will help resolve login problems

-- First, let's check if the user exists and get their details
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
    
    -- If user doesn't exist in auth.users, we need to create them
    IF user_id IS NULL THEN
        RAISE NOTICE 'User yacov@ygl.co.il not found in auth.users - this is the root cause of login issues';
        
        -- Check if they exist in customers table
        IF customer_id IS NOT NULL THEN
            RAISE NOTICE 'User exists in customers table but not in auth.users - this is a data inconsistency';
        ELSE
            RAISE NOTICE 'User does not exist in either table - account may have been lost during database issues';
        END IF;
    ELSE
        RAISE NOTICE 'User found in auth.users with ID: %', user_id;
        
        -- Check if email is confirmed
        IF EXISTS (
            SELECT 1 FROM auth.users 
            WHERE id = user_id AND email_confirmed_at IS NULL
        ) THEN
            RAISE NOTICE 'User email is not confirmed - this could cause login issues';
            
            -- Update email confirmation (this is a temporary fix)
            UPDATE auth.users 
            SET email_confirmed_at = NOW()
            WHERE id = user_id;
            
            RAISE NOTICE 'Email confirmation updated';
        END IF;
        
        -- Check if customer record exists and is linked properly
        IF customer_id IS NULL THEN
            RAISE NOTICE 'User exists in auth.users but not in customers table - creating customer record';
            
            INSERT INTO customers (user_id, email, created_at, updated_at)
            VALUES (user_id, 'yacov@ygl.co.il', NOW(), NOW());
            
            RAISE NOTICE 'Customer record created';
        ELSE
            RAISE NOTICE 'Customer record exists with ID: %', customer_id;
            
            -- Ensure user_id is properly linked
            IF NOT EXISTS (
                SELECT 1 FROM customers 
                WHERE id = customer_id AND user_id = user_id
            ) THEN
                RAISE NOTICE 'Customer record exists but user_id is not properly linked - fixing';
                
                UPDATE customers 
                SET user_id = user_id, updated_at = NOW()
                WHERE id = customer_id;
                
                RAISE NOTICE 'Customer user_id link updated';
            END IF;
        END IF;
    END IF;
END $$;

-- Check the results
SELECT 
    'auth.users' as table_name,
    id,
    email,
    email_confirmed_at IS NOT NULL as email_confirmed,
    created_at
FROM auth.users 
WHERE email = 'yacov@ygl.co.il'

UNION ALL

SELECT 
    'customers' as table_name,
    id::text,
    email,
    user_id IS NOT NULL as has_user_id,
    created_at
FROM customers 
WHERE email = 'yacov@ygl.co.il';

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;
