-- 🔧 GRANT OWNER ACCESS TO yacov@ygl.co.il
-- Run this SQL in Supabase SQL Editor once the database is working

-- =============================================================================
-- STEP 1: VERIFY USER EXISTS
-- =============================================================================

-- Check if yacov@ygl.co.il exists in auth.users
SELECT 
    'USER VERIFICATION' as step,
    id as user_id,
    email,
    created_at
FROM auth.users 
WHERE email = 'yacov@ygl.co.il';

-- =============================================================================
-- STEP 2: CREATE OWNER_CONFIG TABLE IF IT DOESN'T EXIST
-- =============================================================================

-- Create owner_config table with minimal structure
CREATE TABLE IF NOT EXISTS public.owner_config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    system_status TEXT DEFAULT 'active',
    global_settings JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add unique constraint if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'owner_config_owner_user_id_key'
    ) THEN
        ALTER TABLE public.owner_config ADD CONSTRAINT owner_config_owner_user_id_key UNIQUE (owner_user_id);
    END IF;
END $$;

-- =============================================================================
-- STEP 3: GRANT OWNER ACCESS TO yacov@ygl.co.il
-- =============================================================================

-- Insert yacov@ygl.co.il as owner with full access
DO $$
DECLARE
    yacov_user_id UUID;
    existing_owner_id UUID;
BEGIN
    -- Get yacov's user ID
    SELECT id INTO yacov_user_id FROM auth.users WHERE email = 'yacov@ygl.co.il';
    
    IF yacov_user_id IS NULL THEN
        RAISE EXCEPTION 'User yacov@ygl.co.il not found in auth.users';
    END IF;
    
    -- Check if user already exists in owner_config
    SELECT id INTO existing_owner_id FROM public.owner_config WHERE owner_user_id = yacov_user_id;
    
    IF existing_owner_id IS NULL THEN
        -- Insert new record
        INSERT INTO public.owner_config (
            owner_user_id,
            system_status,
            global_settings,
            created_at,
            updated_at
        ) VALUES (
            yacov_user_id,
            'active',
            '{"admin_access": true, "full_permissions": true, "owner": true, "bypass_rls": true}'::jsonb,
            NOW(),
            NOW()
        );
        RAISE NOTICE '✅ Inserted new owner record for yacov@ygl.co.il';
    ELSE
        -- Update existing record
        UPDATE public.owner_config SET 
            system_status = 'active',
            global_settings = '{"admin_access": true, "full_permissions": true, "owner": true, "bypass_rls": true}'::jsonb,
            updated_at = NOW()
        WHERE owner_user_id = yacov_user_id;
        RAISE NOTICE '✅ Updated existing owner record for yacov@ygl.co.il';
    END IF;
END $$;

-- =============================================================================
-- STEP 4: VERIFY OWNER ACCESS
-- =============================================================================

-- Show current owner configuration
SELECT 
    'OWNER ACCESS VERIFICATION' as step,
    oc.owner_user_id,
    u.email as owner_email,
    oc.system_status,
    oc.global_settings,
    oc.created_at,
    oc.updated_at
FROM public.owner_config oc
JOIN auth.users u ON oc.owner_user_id = u.id
WHERE u.email = 'yacov@ygl.co.il';

-- =============================================================================
-- STEP 5: TEST OWNER ACCESS FUNCTION
-- =============================================================================

-- Test the validateOwnerAccess function for yacov@ygl.co.il
DO $$
DECLARE
    yacov_user_id UUID;
    is_owner BOOLEAN;
BEGIN
    -- Get yacov's user ID
    SELECT id INTO yacov_user_id FROM auth.users WHERE email = 'yacov@ygl.co.il';
    
    IF yacov_user_id IS NOT NULL THEN
        -- Check if yacov is in owner_config
        SELECT EXISTS(
            SELECT 1 FROM public.owner_config WHERE owner_user_id = yacov_user_id
        ) INTO is_owner;
        
        IF is_owner THEN
            RAISE NOTICE '✅ YACOV OWNER ACCESS CONFIRMED! User ID: %, Is Owner: %', yacov_user_id, is_owner;
        ELSE
            RAISE NOTICE '❌ YACOV OWNER ACCESS FAILED! User ID: %, Is Owner: %', yacov_user_id, is_owner;
        END IF;
    ELSE
        RAISE NOTICE '⚠️ YACOV USER NOT FOUND! Please ensure yacov@ygl.co.il exists in auth.users';
    END IF;
END $$;

-- =============================================================================
-- STEP 6: SUCCESS MESSAGE
-- =============================================================================

SELECT '🔧 YACOV OWNER ACCESS GRANTED SUCCESSFULLY!' as status;
