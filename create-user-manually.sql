-- Manual user creation script
-- This will create yacov@ygl.co.il if it doesn't exist

-- First, check if user exists
DO $$
DECLARE
    user_id UUID;
    customer_id UUID;
BEGIN
    -- Check if user exists in auth.users
    SELECT id INTO user_id
    FROM auth.users
    WHERE email = 'yacov@ygl.co.il';

    IF user_id IS NULL THEN
        RAISE NOTICE 'User yacov@ygl.co.il not found in auth.users - creating manually';
        
        -- Create user in auth.users (this is a simplified approach)
        -- Note: In a real scenario, you'd need to use Supabase Auth API
        -- For now, we'll create the customer record and hope the user exists
        
        RAISE NOTICE 'Please create the user through Supabase Auth first, then run this script again';
    ELSE
        RAISE NOTICE 'User found with ID: %', user_id;
        
        -- Ensure email is confirmed
        UPDATE auth.users
        SET email_confirmed_at = COALESCE(email_confirmed_at, NOW())
        WHERE id = user_id;
        
        RAISE NOTICE 'Email confirmation updated';
        
        -- Check if customer record exists
        SELECT id INTO customer_id
        FROM customers
        WHERE email = 'yacov@ygl.co.il';
        
        IF customer_id IS NULL THEN
            RAISE NOTICE 'Creating customer record';
            INSERT INTO customers (user_id, email, created_at, updated_at)
            VALUES (user_id, 'yacov@ygl.co.il', NOW(), NOW());
            RAISE NOTICE 'Customer record created';
        ELSE
            RAISE NOTICE 'Customer record exists with ID: %', customer_id;
            UPDATE customers
            SET user_id = user_id, updated_at = NOW()
            WHERE id = customer_id;
            RAISE NOTICE 'Customer record updated';
        END IF;
        
        -- Ensure owner access exists
        IF NOT EXISTS (SELECT 1 FROM owner_config WHERE owner_user_id = user_id) THEN
            INSERT INTO owner_config (owner_user_id, created_at, updated_at)
            VALUES (user_id, NOW(), NOW());
            RAISE NOTICE 'Owner access created';
        ELSE
            RAISE NOTICE 'Owner access already exists';
        END IF;
    END IF;
END $$;

-- Show final status
SELECT 
    'Final user status' as check_type,
    COUNT(*) as auth_users_count
FROM auth.users 
WHERE email = 'yacov@ygl.co.il';

SELECT 
    'Final customer status' as check_type,
    COUNT(*) as customers_count
FROM customers 
WHERE email = 'yacov@ygl.co.il';

SELECT 
    'Final owner status' as check_type,
    COUNT(*) as owner_config_count
FROM owner_config 
WHERE owner_user_id = (SELECT id FROM auth.users WHERE email = 'yacov@ygl.co.il');
