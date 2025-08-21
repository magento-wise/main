-- 🔧 FIX YOUTUBE_CHANNELS CUSTOMER_ID ISSUE
-- Execute this in Supabase SQL Editor to remove customer_id from youtube_channels

-- =============================================================================
-- STEP 1: CHECK CURRENT YOUTUBE_CHANNELS STRUCTURE
-- =============================================================================

SELECT 
    'CURRENT YOUTUBE_CHANNELS STRUCTURE' as info,
    column_name,
    data_type,
    is_nullable,
    column_default,
    ordinal_position
FROM information_schema.columns 
WHERE table_name = 'youtube_channels' 
ORDER BY ordinal_position;

-- =============================================================================
-- STEP 2: CHECK FOR CUSTOMER_ID DATA
-- =============================================================================

-- Count records with customer_id
SELECT 
    'CUSTOMER_ID DATA CHECK' as info,
    COUNT(*) as total_records,
    COUNT(CASE WHEN customer_id IS NOT NULL THEN 1 END) as records_with_customer_id,
    COUNT(CASE WHEN user_id IS NOT NULL THEN 1 END) as records_with_user_id,
    COUNT(CASE WHEN customer_id IS NOT NULL AND user_id IS NOT NULL THEN 1 END) as records_with_both
FROM youtube_channels;

-- =============================================================================
-- STEP 3: SHOW SAMPLE DATA
-- =============================================================================

-- Show sample records with both customer_id and user_id
SELECT 
    'SAMPLE MIXED DATA' as info,
    id,
    channel_name,
    customer_id,
    user_id,
    created_at
FROM youtube_channels 
WHERE customer_id IS NOT NULL AND user_id IS NOT NULL
LIMIT 5;

-- =============================================================================
-- STEP 4: REMOVE CUSTOMER_ID COLUMN
-- =============================================================================

-- Drop the customer_id column from youtube_channels
ALTER TABLE youtube_channels DROP COLUMN IF EXISTS customer_id;

-- =============================================================================
-- STEP 5: VERIFY FIXED STRUCTURE
-- =============================================================================

-- Show updated table structure
SELECT 
    'FIXED YOUTUBE_CHANNELS STRUCTURE' as info,
    column_name,
    data_type,
    is_nullable,
    column_default,
    ordinal_position
FROM information_schema.columns 
WHERE table_name = 'youtube_channels' 
ORDER BY ordinal_position;

-- =============================================================================
-- STEP 6: TEST INSERT
-- =============================================================================

-- Test that we can insert with just user_id
DO $$
DECLARE
    test_user_id UUID;
    test_error TEXT;
BEGIN
    -- Get a test user ID
    SELECT id INTO test_user_id FROM auth.users WHERE email = 'yacov@ygl.co.il';
    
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
                'Test Channel - Customer ID Removed',
                'https://www.youtube.com/channel/TEST_CHANNEL',
                true
            );
            
            RAISE NOTICE '✅ Test insert successful! Customer ID column removed.';
            
            -- Clean up test record
            DELETE FROM youtube_channels WHERE channel_id LIKE 'TEST_CHANNEL_%';
            
        EXCEPTION WHEN OTHERS THEN
            test_error := SQLERRM;
            RAISE NOTICE '❌ Test insert failed: %', test_error;
        END;
    ELSE
        RAISE NOTICE '⚠️ Test user not found';
    END IF;
END $$;

-- =============================================================================
-- STEP 7: SUCCESS MESSAGE
-- =============================================================================

SELECT '🔧 YOUTUBE_CHANNELS CUSTOMER_ID ISSUE FIXED!' as status;
