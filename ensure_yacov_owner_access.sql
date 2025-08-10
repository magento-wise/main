-- 🔧 ENSURE YACOV OWNER ACCESS
-- Execute this in Supabase SQL Editor to give yacov@ygl.co.il full owner access

-- =============================================================================
-- STEP 1: GET YACOV'S USER ID
-- =============================================================================

-- Find yacov@ygl.co.il user ID
SELECT 
    'YACOV USER INFO' as info,
    id as user_id,
    email,
    created_at
FROM auth.users 
WHERE email = 'yacov@ygl.co.il';

-- =============================================================================
-- STEP 2: ENSURE OWNER_CONFIG TABLE EXISTS
-- =============================================================================

-- Create owner_config table if it doesn't exist
CREATE TABLE IF NOT EXISTS owner_config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    owner_email TEXT NOT NULL,
    access_level TEXT DEFAULT 'full' CHECK (access_level IN ('full', 'limited', 'readonly')),
    permissions JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(owner_user_id)
);

-- =============================================================================
-- STEP 3: ADD YACOV TO OWNER_CONFIG
-- =============================================================================

-- Insert yacov@ygl.co.il as owner with full access
INSERT INTO owner_config (owner_user_id, owner_email, access_level, permissions)
SELECT 
    id,
    'yacov@ygl.co.il',
    'full',
    '{"admin": true, "developer": true, "billing": true, "users": true, "analytics": true, "system": true}'::jsonb
FROM auth.users 
WHERE email = 'yacov@ygl.co.il'
ON CONFLICT (owner_user_id) 
DO UPDATE SET 
    access_level = 'full',
    permissions = '{"admin": true, "developer": true, "billing": true, "users": true, "analytics": true, "system": true}'::jsonb,
    updated_at = NOW();

-- =============================================================================
-- STEP 4: VERIFY OWNER ACCESS
-- =============================================================================

-- Show current owner configuration
SELECT 
    'CURRENT OWNERS' as info,
    oc.owner_email,
    oc.access_level,
    oc.permissions,
    oc.created_at,
    oc.updated_at
FROM owner_config oc
ORDER BY oc.created_at;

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
            SELECT 1 FROM owner_config WHERE owner_user_id = yacov_user_id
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

SELECT '🔧 YACOV OWNER ACCESS CONFIGURED!' as status;
