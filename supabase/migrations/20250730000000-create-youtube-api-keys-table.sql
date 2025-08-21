-- Create dedicated YouTube API Keys table
-- This provides a cleaner, more intuitive interface for YouTube API key management

-- Create the new YouTube API keys table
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

-- Migrate existing YouTube API keys from platform_api_keys
INSERT INTO youtube_api_keys (
    api_key,
    user_id,
    is_active,
    daily_quota_limit,
    daily_quota_used,
    error_count,
    priority,
    last_used_at,
    notes,
    created_at,
    updated_at
)
SELECT 
    api_key,
    user_id,
    CASE WHEN status = 'active' THEN true ELSE false END,
    daily_quota_limit,
    daily_quota_used,
    error_count,
    priority,
    last_used_at,
    notes,
    created_at,
    updated_at
FROM platform_api_keys 
WHERE provider = 'youtube'
ON CONFLICT (api_key) DO UPDATE SET
    is_active = EXCLUDED.is_active,
    daily_quota_used = EXCLUDED.daily_quota_used,
    error_count = EXCLUDED.error_count,
    updated_at = NOW();

-- Create a function to get the best available YouTube API key
CREATE OR REPLACE FUNCTION get_best_youtube_api_key(user_id_param UUID DEFAULT NULL)
RETURNS TEXT AS $$
DECLARE
    selected_api_key TEXT;
BEGIN
    -- Try to get user's API key first
    IF user_id_param IS NOT NULL THEN
        SELECT api_key INTO selected_api_key
        FROM youtube_api_keys
        WHERE user_id = user_id_param 
          AND is_active = true
          AND daily_quota_used < daily_quota_limit
        ORDER BY priority ASC, daily_quota_used ASC
        LIMIT 1;
    END IF;
    
    -- Fallback to system API key if no user key found
    IF selected_api_key IS NULL THEN
        SELECT api_key INTO selected_api_key
        FROM youtube_api_keys
        WHERE user_id IS NULL 
          AND is_active = true
          AND daily_quota_used < daily_quota_limit
        ORDER BY priority ASC, daily_quota_used ASC
        LIMIT 1;
    END IF;
    
    RETURN selected_api_key;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Verify the migration
DO $$
DECLARE
    migrated_count INTEGER;
    total_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO migrated_count FROM youtube_api_keys;
    SELECT COUNT(*) INTO total_count FROM platform_api_keys WHERE provider = 'youtube';
    
    RAISE NOTICE 'YouTube API Keys migration completed:';
    RAISE NOTICE '- Total keys in youtube_api_keys: %', migrated_count;
    RAISE NOTICE '- Total keys in platform_api_keys (youtube): %', total_count;
    
    IF migrated_count = 0 THEN
        RAISE WARNING 'No YouTube API keys were migrated!';
    END IF;
END $$; 