-- Complete Database Setup for YouTube Monitoring System
-- This script creates all missing tables and sets up the complete system

-- =============================================================================
-- STEP 1: CREATE CORE API KEY TABLES
-- =============================================================================

-- YouTube API Keys Table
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

-- OpenAI API Keys Table
CREATE TABLE IF NOT EXISTS openai_api_keys (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    api_key TEXT NOT NULL UNIQUE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    is_active BOOLEAN DEFAULT true,
    daily_quota_limit INTEGER DEFAULT 10000,
    daily_quota_used INTEGER DEFAULT 0,
    error_count INTEGER DEFAULT 0,
    model_preference TEXT DEFAULT 'gpt-4o-mini',
    organization_id TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================================================
-- STEP 2: CREATE CORE BUSINESS TABLES
-- =============================================================================

-- Customers Table
CREATE TABLE IF NOT EXISTS customers (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT,
    name TEXT,
    company_name TEXT,
    strategy_settings JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- YouTube Channels Table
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

-- =============================================================================
-- STEP 3: CREATE CONTENT MANAGEMENT TABLES
-- =============================================================================

-- Article Previews Table
CREATE TABLE IF NOT EXISTS article_previews (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    video_id TEXT NOT NULL,
    channel_name TEXT,
    video_title TEXT,
    suggested_title TEXT,
    summary TEXT,
    strategic_value TEXT,
    key_points TEXT[],
    seo_keywords TEXT[],
    language TEXT DEFAULT 'English',
    status TEXT DEFAULT 'pending',
    youtube_upload_date TIMESTAMP WITH TIME ZONE,
    youtube_view_count INTEGER DEFAULT 0,
    youtube_thumbnail_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, video_id)
);

-- Articles Table
CREATE TABLE IF NOT EXISTS articles (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    preview_id UUID REFERENCES article_previews(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    content TEXT,
    status TEXT DEFAULT 'draft',
    workflow_stage TEXT DEFAULT 'new_suggestions',
    published_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================================================
-- STEP 4: CREATE SYSTEM TABLES
-- =============================================================================

-- Owner Config Table
CREATE TABLE IF NOT EXISTS owner_config (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    owner_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    system_status TEXT DEFAULT 'active',
    global_settings JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- System Controls Table
CREATE TABLE IF NOT EXISTS system_controls (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    setting_key TEXT UNIQUE NOT NULL,
    setting_value TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================================================
-- STEP 5: CREATE INDEXES FOR PERFORMANCE
-- =============================================================================

-- YouTube API Keys indexes
CREATE INDEX IF NOT EXISTS idx_youtube_api_keys_user_id ON youtube_api_keys(user_id);
CREATE INDEX IF NOT EXISTS idx_youtube_api_keys_active ON youtube_api_keys(is_active);
CREATE INDEX IF NOT EXISTS idx_youtube_api_keys_priority ON youtube_api_keys(priority);

-- OpenAI API Keys indexes
CREATE INDEX IF NOT EXISTS idx_openai_api_keys_user_id ON openai_api_keys(user_id);
CREATE INDEX IF NOT EXISTS idx_openai_api_keys_active ON openai_api_keys(is_active);

-- Customers indexes
CREATE INDEX IF NOT EXISTS idx_customers_user_id ON customers(user_id);
CREATE INDEX IF NOT EXISTS idx_customers_email ON customers(email);

-- YouTube Channels indexes
CREATE INDEX IF NOT EXISTS idx_youtube_channels_user_id ON youtube_channels(user_id);
CREATE INDEX IF NOT EXISTS idx_youtube_channels_active ON youtube_channels(active_status);
CREATE INDEX IF NOT EXISTS idx_youtube_channels_monitoring ON youtube_channels(monitoring_status);

-- Article Previews indexes
CREATE INDEX IF NOT EXISTS idx_article_previews_user_id ON article_previews(user_id);
CREATE INDEX IF NOT EXISTS idx_article_previews_status ON article_previews(status);
CREATE INDEX IF NOT EXISTS idx_article_previews_video_id ON article_previews(video_id);

-- Articles indexes
CREATE INDEX IF NOT EXISTS idx_articles_user_id ON articles(user_id);
CREATE INDEX IF NOT EXISTS idx_articles_status ON articles(status);
CREATE INDEX IF NOT EXISTS idx_articles_workflow_stage ON articles(workflow_stage);

-- =============================================================================
-- STEP 6: ENABLE ROW LEVEL SECURITY
-- =============================================================================

-- Enable RLS on all tables
ALTER TABLE youtube_api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE openai_api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE youtube_channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE article_previews ENABLE ROW LEVEL SECURITY;
ALTER TABLE articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE owner_config ENABLE ROW LEVEL SECURITY;

-- =============================================================================
-- STEP 7: CREATE RLS POLICIES
-- =============================================================================

-- YouTube API Keys policies
CREATE POLICY "Users can manage their own YouTube API keys" 
ON youtube_api_keys FOR ALL 
USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "System can access all YouTube API keys" 
ON youtube_api_keys FOR ALL 
USING (auth.role() = 'service_role');

-- OpenAI API Keys policies
CREATE POLICY "Users can manage their own OpenAI API keys" 
ON openai_api_keys FOR ALL 
USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "System can access all OpenAI API keys" 
ON openai_api_keys FOR ALL 
USING (auth.role() = 'service_role');

-- Customers policies
CREATE POLICY "Users can manage their own customer data" 
ON customers FOR ALL 
USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "System can access all customer data" 
ON customers FOR ALL 
USING (auth.role() = 'service_role');

-- YouTube Channels policies
CREATE POLICY "Users can manage their own YouTube channels" 
ON youtube_channels FOR ALL 
USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "System can access all YouTube channels" 
ON youtube_channels FOR ALL 
USING (auth.role() = 'service_role');

-- Article Previews policies
CREATE POLICY "Users can manage their own article previews" 
ON article_previews FOR ALL 
USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "System can access all article previews" 
ON article_previews FOR ALL 
USING (auth.role() = 'service_role');

-- Articles policies
CREATE POLICY "Users can manage their own articles" 
ON articles FOR ALL 
USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "System can access all articles" 
ON articles FOR ALL 
USING (auth.role() = 'service_role');

-- Owner Config policies
CREATE POLICY "Owner can manage owner config" 
ON owner_config FOR ALL 
USING (auth.uid() = owner_user_id) WITH CHECK (auth.uid() = owner_user_id);

CREATE POLICY "System can access owner config" 
ON owner_config FOR ALL 
USING (auth.role() = 'service_role');

-- =============================================================================
-- STEP 8: ADD SAMPLE DATA
-- =============================================================================

-- Add sample data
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
            
        -- Add customer record
        INSERT INTO customers (
            user_id,
            email,
            name,
            strategy_settings
        ) VALUES (
            test_user_id,
            'test@example.com',
            'Test Customer',
            '{"language": "English", "content_style": "professional"}'::jsonb
        )
        ON CONFLICT (user_id) DO UPDATE SET
            updated_at = NOW();
            
        -- Add test channel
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
            
        -- Add owner config
        INSERT INTO owner_config (
            owner_user_id,
            system_status,
            global_settings
        ) VALUES (
            test_user_id,
            'active',
            '{"admin_access": true, "full_permissions": true}'::jsonb
        )
        ON CONFLICT (owner_user_id) DO UPDATE SET
            system_status = 'active',
            updated_at = NOW();
            
        RAISE NOTICE '✅ Sample data added for user: %', test_user_id;
        RAISE NOTICE '⚠️ IMPORTANT: Replace "YOUR_YOUTUBE_API_KEY_HERE" with your actual YouTube API key!';
    ELSE
        RAISE NOTICE '⚠️ No users found in auth.users table';
    END IF;
END $$;

-- =============================================================================
-- STEP 9: VERIFY SETUP
-- =============================================================================

-- Show all created tables
SELECT 
    'CREATED TABLES' as info,
    table_name,
    table_type
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN (
    'youtube_api_keys', 'openai_api_keys', 'customers', 'youtube_channels', 
    'article_previews', 'articles', 'owner_config', 'system_controls'
)
ORDER BY table_name;

-- Show data counts
SELECT 
    'DATA COUNTS' as info,
    'youtube_api_keys' as table_name,
    COUNT(*) as record_count
FROM youtube_api_keys

UNION ALL

SELECT 
    'DATA COUNTS' as info,
    'customers' as table_name,
    COUNT(*) as record_count
FROM customers

UNION ALL

SELECT 
    'DATA COUNTS' as info,
    'youtube_channels' as table_name,
    COUNT(*) as record_count
FROM youtube_channels

UNION ALL

SELECT 
    'DATA COUNTS' as info,
    'owner_config' as table_name,
    COUNT(*) as record_count
FROM owner_config;
