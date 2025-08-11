-- Create Missing Tables for YouTube Monitoring
-- This script creates the tables needed for YouTube monitoring to work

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

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_youtube_api_keys_user_id ON youtube_api_keys(user_id);
CREATE INDEX IF NOT EXISTS idx_youtube_api_keys_active ON youtube_api_keys(is_active);

-- Enable RLS
ALTER TABLE youtube_api_keys ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can manage their own YouTube API keys" 
ON youtube_api_keys 
FOR ALL 
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "System can access all YouTube API keys" 
ON youtube_api_keys 
FOR ALL 
USING (auth.role() = 'service_role');

-- =============================================================================
-- STEP 2: CREATE YOUTUBE_CHANNELS TABLE (if it doesn't exist)
-- =============================================================================

-- Create youtube_channels table
CREATE TABLE IF NOT EXISTS youtube_channels (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    channel_id TEXT NOT NULL,
    channel_name TEXT NOT NULL,
    channel_url TEXT,
    active_status BOOLEAN DEFAULT true,
    monitoring_status TEXT DEFAULT 'active',
    last_checked_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, channel_id)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_youtube_channels_user_id ON youtube_channels(user_id);
CREATE INDEX IF NOT EXISTS idx_youtube_channels_active ON youtube_channels(active_status);

-- Enable RLS
ALTER TABLE youtube_channels ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can manage their own YouTube channels" 
ON youtube_channels 
FOR ALL 
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "System can access all YouTube channels" 
ON youtube_channels 
FOR ALL 
USING (auth.role() = 'service_role');

-- =============================================================================
-- STEP 3: CREATE ARTICLE_PREVIEWS TABLE (if it doesn't exist)
-- =============================================================================

-- Create article_previews table
CREATE TABLE IF NOT EXISTS article_previews (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    video_id TEXT NOT NULL,
    channel_name TEXT,
    video_title TEXT,
    suggested_title TEXT,
    summary TEXT,
    strategic_value TEXT,
    status TEXT DEFAULT 'pending',
    youtube_upload_date TIMESTAMP WITH TIME ZONE,
    youtube_view_count INTEGER DEFAULT 0,
    youtube_thumbnail_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, video_id)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_article_previews_user_id ON article_previews(user_id);
CREATE INDEX IF NOT EXISTS idx_article_previews_status ON article_previews(status);

-- Enable RLS
ALTER TABLE article_previews ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can manage their own article previews" 
ON article_previews 
FOR ALL 
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "System can access all article previews" 
ON article_previews 
FOR ALL 
USING (auth.role() = 'service_role');

-- =============================================================================
-- STEP 4: ADD SAMPLE DATA
-- =============================================================================

-- Add a YouTube API key (replace with your actual key)
DO $$
DECLARE
    test_user_id UUID;
BEGIN
    -- Get the first user from auth.users
    SELECT id INTO test_user_id FROM auth.users LIMIT 1;
    
    IF test_user_id IS NOT NULL THEN
        -- Add YouTube API key
        INSERT INTO youtube_api_keys (
            user_id,
            api_key,
            is_active,
            daily_quota_limit,
            priority,
            notes
        ) VALUES (
            test_user_id,
            'YOUR_YOUTUBE_API_KEY_HERE', -- REPLACE WITH YOUR ACTUAL API KEY!
            true,
            10000,
            1,
            'Primary YouTube API key for content generation'
        )
        ON CONFLICT (api_key) DO UPDATE SET
            is_active = true,
            updated_at = NOW();
            
        -- Add a test channel
        INSERT INTO youtube_channels (
            user_id,
            channel_id,
            channel_name,
            channel_url,
            active_status
        ) VALUES (
            test_user_id,
            'UCjTjeHoTNrt4UBeL8LrKzng', -- Adidas official channel
            'Adidas',
            'https://www.youtube.com/@adidas',
            true
        )
        ON CONFLICT (user_id, channel_id) DO UPDATE SET
            active_status = true,
            updated_at = NOW();
            
        RAISE NOTICE '✅ Sample data added for user: %', test_user_id;
        RAISE NOTICE '⚠️ IMPORTANT: Replace "YOUR_YOUTUBE_API_KEY_HERE" with your actual YouTube API key!';
    ELSE
        RAISE NOTICE '⚠️ No users found in auth.users table';
    END IF;
END $$;

-- =============================================================================
-- STEP 5: VERIFY SETUP
-- =============================================================================

-- Check all created tables
SELECT 
    'CREATED TABLES' as info,
    table_name,
    table_type
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('youtube_api_keys', 'youtube_channels', 'article_previews')
ORDER BY table_name;

-- Check data counts
SELECT 
    'DATA COUNTS' as info,
    'youtube_api_keys' as table_name,
    COUNT(*) as record_count
FROM youtube_api_keys

UNION ALL

SELECT 
    'DATA COUNTS' as info,
    'youtube_channels' as table_name,
    COUNT(*) as record_count
FROM youtube_channels

UNION ALL

SELECT 
    'DATA COUNTS' as info,
    'article_previews' as table_name,
    COUNT(*) as record_count
FROM article_previews;
