-- 🔧 FIX YOUTUBE_CHANNELS TABLE STRUCTURE
-- Execute this in Supabase SQL Editor to fix the customer_id issue

-- =============================================================================
-- STEP 1: CHECK CURRENT TABLE STRUCTURE
-- =============================================================================

-- Show current youtube_channels table structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default,
    ordinal_position
FROM information_schema.columns 
WHERE table_name = 'youtube_channels' 
ORDER BY ordinal_position;

-- =============================================================================
-- STEP 2: FIX TABLE STRUCTURE
-- =============================================================================

-- Drop the customer_id column if it exists and is causing issues
ALTER TABLE youtube_channels DROP COLUMN IF EXISTS customer_id;

-- Ensure user_id column exists and is properly configured
ALTER TABLE youtube_channels 
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

-- Make user_id NOT NULL if it's not already
ALTER TABLE youtube_channels ALTER COLUMN user_id SET NOT NULL;

-- Add unique constraint on user_id + channel_id to prevent duplicates
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'youtube_channels_user_channel_unique'
    ) THEN
        ALTER TABLE youtube_channels 
        ADD CONSTRAINT youtube_channels_user_channel_unique 
        UNIQUE (user_id, channel_id);
    END IF;
END $$;

-- Add index for performance
CREATE INDEX IF NOT EXISTS idx_youtube_channels_user_id 
ON youtube_channels(user_id);

CREATE INDEX IF NOT EXISTS idx_youtube_channels_user_active 
ON youtube_channels(user_id, active_status);

-- =============================================================================
-- STEP 3: VERIFY FIXED STRUCTURE
-- =============================================================================

-- Show updated table structure
SELECT 
    'UPDATED TABLE STRUCTURE' as info,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'youtube_channels' 
ORDER BY ordinal_position;

-- Show constraints
SELECT 
    constraint_name,
    constraint_type,
    table_name
FROM information_schema.table_constraints 
WHERE table_name = 'youtube_channels';

-- Show indexes
SELECT 
    indexname,
    indexdef
FROM pg_indexes 
WHERE tablename = 'youtube_channels';

-- =============================================================================
-- STEP 4: TEST INSERT
-- =============================================================================

-- Test that we can insert with just user_id (this will fail if there are still issues)
-- Note: Replace 'test-user-id' with an actual user ID from your auth.users table
DO $$
DECLARE
    test_user_id UUID;
BEGIN
    -- Get a test user ID
    SELECT id INTO test_user_id FROM auth.users LIMIT 1;
    
    IF test_user_id IS NOT NULL THEN
        -- Try to insert a test record
        INSERT INTO youtube_channels (
            user_id,
            channel_id,
            channel_name,
            channel_url,
            active_status
        ) VALUES (
            test_user_id,
            'TEST_CHANNEL_ID_' || EXTRACT(EPOCH FROM NOW())::TEXT,
            'Test Channel',
            'https://www.youtube.com/channel/TEST_CHANNEL_ID',
            true
        );
        
        RAISE NOTICE '✅ Test insert successful with user_id: %', test_user_id;
        
        -- Clean up test record
        DELETE FROM youtube_channels WHERE channel_id LIKE 'TEST_CHANNEL_ID_%';
        
    ELSE
        RAISE NOTICE '⚠️ No users found in auth.users table';
    END IF;
END $$;

-- =============================================================================
-- STEP 5: SUCCESS MESSAGE
-- =============================================================================

SELECT '🔧 YOUTUBE_CHANNELS TABLE STRUCTURE FIXED!' as status;
