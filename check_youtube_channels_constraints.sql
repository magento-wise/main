-- 🔍 CHECK YOUTUBE_CHANNELS CONSTRAINTS AND TRIGGERS
-- Execute this in Supabase SQL Editor to diagnose the customer_id issue

-- =============================================================================
-- STEP 1: CHECK TABLE STRUCTURE
-- =============================================================================

-- Show current table structure
SELECT 
    'TABLE STRUCTURE' as info,
    column_name,
    data_type,
    is_nullable,
    column_default,
    ordinal_position
FROM information_schema.columns 
WHERE table_name = 'youtube_channels' 
ORDER BY ordinal_position;

-- =============================================================================
-- STEP 2: CHECK CONSTRAINTS
-- =============================================================================

-- Show all constraints
SELECT 
    'CONSTRAINTS' as info,
    constraint_name,
    constraint_type,
    table_name,
    column_name
FROM information_schema.table_constraints tc
JOIN information_schema.constraint_column_usage ccu 
    ON tc.constraint_name = ccu.constraint_name
WHERE tc.table_name = 'youtube_channels';

-- Show check constraints specifically
SELECT 
    'CHECK CONSTRAINTS' as info,
    conname as constraint_name,
    pg_get_constraintdef(oid) as constraint_definition
FROM pg_constraint 
WHERE conrelid = 'youtube_channels'::regclass 
AND contype = 'c';

-- =============================================================================
-- STEP 3: CHECK TRIGGERS
-- =============================================================================

-- Show all triggers
SELECT 
    'TRIGGERS' as info,
    trigger_name,
    event_manipulation,
    action_statement,
    action_timing
FROM information_schema.triggers 
WHERE event_object_table = 'youtube_channels';

-- =============================================================================
-- STEP 4: CHECK DEFAULT VALUES
-- =============================================================================

-- Show columns with default values
SELECT 
    'DEFAULT VALUES' as info,
    column_name,
    column_default,
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'youtube_channels' 
AND column_default IS NOT NULL;

-- =============================================================================
-- STEP 5: CHECK FOR CUSTOMER_ID COLUMN
-- =============================================================================

-- Check if customer_id column exists
SELECT 
    'CUSTOMER_ID CHECK' as info,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_name = 'youtube_channels' 
            AND column_name = 'customer_id'
        ) THEN 'customer_id column EXISTS'
        ELSE 'customer_id column DOES NOT EXIST'
    END as status;

-- If customer_id exists, show its properties
SELECT 
    'CUSTOMER_ID PROPERTIES' as info,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'youtube_channels' 
AND column_name = 'customer_id';

-- =============================================================================
-- STEP 6: TEST INSERT WITHOUT CUSTOMER_ID
-- =============================================================================

-- Try to insert a test record to see the exact error
DO $$
DECLARE
    test_user_id UUID;
    test_error TEXT;
BEGIN
    -- Get a test user ID
    SELECT id INTO test_user_id FROM auth.users LIMIT 1;
    
    IF test_user_id IS NOT NULL THEN
        BEGIN
            -- Try to insert a test record
            INSERT INTO youtube_channels (
                user_id,
                channel_id,
                channel_name,
                channel_url,
                active_status
            ) VALUES (
                test_user_id,
                'TEST_CHANNEL_' || EXTRACT(EPOCH FROM NOW())::TEXT,
                'Test Channel',
                'https://www.youtube.com/channel/TEST_CHANNEL',
                true
            );
            
            RAISE NOTICE '✅ Test insert successful!';
            
            -- Clean up
            DELETE FROM youtube_channels WHERE channel_id LIKE 'TEST_CHANNEL_%';
            
        EXCEPTION WHEN OTHERS THEN
            test_error := SQLERRM;
            RAISE NOTICE '❌ Test insert failed: %', test_error;
        END;
    ELSE
        RAISE NOTICE '⚠️ No users found in auth.users table';
    END IF;
END $$;
