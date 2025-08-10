-- 🔧 CREATE MISSING CUSTOMER RECORD
-- Run this SQL in Supabase SQL Editor to create the missing customer

-- =============================================================================
-- STEP 1: CHECK IF USER EXISTS
-- =============================================================================

-- Check if the user exists in auth.users
SELECT
    'USER CHECK' as step,
    id as user_id,
    email,
    created_at
FROM auth.users
WHERE id = 'a8bb1e5c-617e-4850-94cd-2b31174ca482';

-- =============================================================================
-- STEP 2: CREATE CUSTOMER RECORD
-- =============================================================================

-- Create customer record if it doesn't exist
DO $$
DECLARE
    user_exists BOOLEAN;
    customer_exists BOOLEAN;
BEGIN
    -- Check if user exists
    SELECT EXISTS(
        SELECT 1 FROM auth.users WHERE id = 'a8bb1e5c-617e-4850-94cd-2b31174ca482'
    ) INTO user_exists;
    
    IF NOT user_exists THEN
        RAISE EXCEPTION 'User a8bb1e5c-617e-4850-94cd-2b31174ca482 does not exist in auth.users';
    END IF;
    
    -- Check if customer record already exists
    SELECT EXISTS(
        SELECT 1 FROM public.customers WHERE user_id = 'a8bb1e5c-617e-4850-94cd-2b31174ca482'
    ) INTO customer_exists;
    
    IF customer_exists THEN
        RAISE NOTICE '✅ Customer record already exists for user a8bb1e5c-617e-4850-94cd-2b31174ca482';
    ELSE
        -- Create customer record
        INSERT INTO public.customers (
            user_id,
            email,
            name,
            status,
            plan_type,
            created_at,
            updated_at
        )
        VALUES (
            'a8bb1e5c-617e-4850-94cd-2b31174ca482',
            'yacov@ygl.co.il',
            'Yacov',
            'active',
            'ltd',
            NOW(),
            NOW()
        );
        
        RAISE NOTICE '✅ Customer record created successfully for user a8bb1e5c-617e-4850-94cd-2b31174ca482';
    END IF;
END $$;

-- =============================================================================
-- STEP 3: VERIFY CUSTOMER CREATION
-- =============================================================================

-- Show the created customer record
SELECT
    'CUSTOMER VERIFICATION' as step,
    c.id as customer_id,
    c.user_id,
    c.email,
    c.name,
    c.status,
    c.plan_type,
    c.created_at
FROM public.customers c
WHERE c.user_id = 'a8bb1e5c-617e-4850-94cd-2b31174ca482';

-- =============================================================================
-- STEP 4: SUCCESS MESSAGE
-- =============================================================================

SELECT '🔧 MISSING CUSTOMER RECORD CREATED SUCCESSFULLY!' as status;
