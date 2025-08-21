-- Setup YouTube API Keys
-- This script creates the youtube_api_keys table and adds a YouTube API key

-- =============================================================================
-- STEP 1: CREATE YOUTUBE_API_KEYS TABLE
-- =============================================================================

-- Create the youtube_api_keys table
CREATE TABLE IF NOT EXISTS youtube_api_keys (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    api_key TEXT NOT NULL UNIQUE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    is_active BOOLEAN DEFAULT true,
    daily_quota_limit INTEGER DEFAULT 10000,
    daily_quota_used INTEGER DEFAULT 0,
    error_count INTEGER DEFAULT 0,
    priority INTEGER DEFAULT 1,
    last_used_at TIMESTAMP WITH TIME ZONE,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_youtube_api_keys_user_id ON youtube_api_keys(user_id);
CREATE INDEX IF NOT EXISTS idx_youtube_api_keys_active ON youtube_api_keys(is_active);
CREATE INDEX IF NOT EXISTS idx_youtube_api_keys_priority ON youtube_api_keys(priority);

-- Add RLS (Row Level Security) policies
ALTER TABLE youtube_api_keys ENABLE ROW LEVEL SECURITY;

-- Policy for users to see their own API keys
CREATE POLICY "Users can view their own YouTube API keys" ON youtube_api_keys
    FOR SELECT USING (auth.uid() = user_id);

-- Policy for users to insert their own API keys
CREATE POLICY "Users can insert their own YouTube API keys" ON youtube_api_keys
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Policy for users to update their own API keys
CREATE POLICY "Users can update their own YouTube API keys" ON youtube_api_keys
    FOR UPDATE USING (auth.uid() = user_id);

-- Policy for users to delete their own API keys
CREATE POLICY "Users can delete their own YouTube API keys" ON youtube_api_keys
    FOR DELETE USING (auth.uid() = user_id);

-- Policy for system/admin access (service role)
CREATE POLICY "System can access all YouTube API keys" ON youtube_api_keys
    FOR ALL USING (auth.role() = 'service_role');

-- =============================================================================
-- STEP 2: ADD YOUTUBE API KEY
-- =============================================================================

-- Get a user ID to associate with the API key
DO $$
DECLARE
    test_user_id UUID;
BEGIN
    -- Get the first user from auth.users
    SELECT id INTO test_user_id FROM auth.users LIMIT 1;
    
    IF test_user_id IS NOT NULL THEN
        -- Add YouTube API key (replace with your actual key)
        INSERT INTO youtube_api_keys (
            user_id,
            api_key,
            is_active,
            daily_quota_limit,
            daily_quota_used,
            priority,
            notes,
            created_at,
            updated_at
        ) VALUES (
            test_user_id,
            'YOUR_YOUTUBE_API_KEY_HERE', -- REPLACE THIS WITH YOUR ACTUAL API KEY!
            true,
            10000,
            0,
            1,
            'Primary YouTube API key for content generation',
            NOW(),
            NOW()
        )
        ON CONFLICT (api_key) DO UPDATE SET
            is_active = true,
            daily_quota_used = 0,
            error_count = 0,
            updated_at = NOW();
            
        RAISE NOTICE '✅ YouTube API key added for user: %', test_user_id;
        RAISE NOTICE '⚠️ IMPORTANT: Replace "YOUR_YOUTUBE_API_KEY_HERE" with your actual YouTube API key!';
    ELSE
        RAISE NOTICE '⚠️ No users found in auth.users table';
    END IF;
END $$;

-- =============================================================================
-- STEP 3: VERIFY SETUP
-- =============================================================================

-- Check if the table was created
SELECT 
    'YOUTUBE_API_KEYS TABLE STATUS' as info,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.tables 
            WHERE table_name = 'youtube_api_keys' 
            AND table_schema = 'public'
        ) THEN '✅ CREATED SUCCESSFULLY'
        ELSE '❌ FAILED TO CREATE'
    END as table_status;

-- Check if API keys were added
SELECT 
    'API KEYS STATUS' as info,
    COUNT(*) as total_keys,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active_keys
FROM youtube_api_keys;
