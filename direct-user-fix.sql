-- Direct user fix script
-- This will check and fix the user issue step by step

-- Step 1: Check what users exist
SELECT 
    'Step 1: Users in auth.users' as step,
    COUNT(*) as total_users
FROM auth.users;

-- Step 2: Check if yacov@ygl.co.il exists
SELECT 
    'Step 2: yacov@ygl.co.il check' as step,
    CASE 
        WHEN EXISTS (SELECT 1 FROM auth.users WHERE email = 'yacov@ygl.co.il') 
        THEN 'EXISTS' 
        ELSE 'MISSING - NEEDS TO BE CREATED' 
    END as status;

-- Step 3: Show any existing users
SELECT 
    'Step 3: Existing users' as step,
    email,
    email_confirmed_at IS NOT NULL as email_confirmed,
    created_at
FROM auth.users
ORDER BY created_at DESC;

-- Step 4: Check customer records
SELECT 
    'Step 4: Customer records' as step,
    COUNT(*) as total_customers,
    COUNT(CASE WHEN email = 'yacov@ygl.co.il' THEN 1 END) as yacov_customer
FROM customers;

-- Step 5: Check owner config
SELECT 
    'Step 5: Owner config' as step,
    COUNT(*) as total_owner_entries
FROM owner_config;

-- Step 6: If yacov@ygl.co.il doesn't exist, create placeholder records
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'yacov@ygl.co.il') THEN
        RAISE NOTICE 'USER yacov@ygl.co.il DOES NOT EXIST';
        RAISE NOTICE '';
        RAISE NOTICE 'SOLUTION:';
        RAISE NOTICE '1. Go to Supabase Dashboard → Authentication → Users';
        RAISE NOTICE '2. Click "Add User"';
        RAISE NOTICE '3. Email: yacov@ygl.co.il';
        RAISE NOTICE '4. Set a password';
        RAISE NOTICE '5. Check "Email Confirmed"';
        RAISE NOTICE '6. Click "Create User"';
        RAISE NOTICE '7. Then run link-user.sql';
        RAISE NOTICE '';
    ELSE
        RAISE NOTICE 'User yacov@ygl.co.il EXISTS - checking links...';
        
        -- Update customer record
        UPDATE customers 
        SET user_id = (SELECT id FROM auth.users WHERE email = 'yacov@ygl.co.il'),
            updated_at = NOW()
        WHERE email = 'yacov@ygl.co.il';
        
        -- Create owner access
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
        
        RAISE NOTICE 'User links updated successfully';
    END IF;
END $$;

-- Step 7: Final status
SELECT 
    'Step 7: Final status' as step,
    (SELECT COUNT(*) FROM auth.users WHERE email = 'yacov@ygl.co.il') as user_exists,
    (SELECT COUNT(*) FROM customers WHERE email = 'yacov@ygl.co.il') as customer_exists,
    (SELECT COUNT(*) FROM owner_config WHERE owner_user_id = (SELECT id FROM auth.users WHERE email = 'yacov@ygl.co.il')) as owner_access_exists;
