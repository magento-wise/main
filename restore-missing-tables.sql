-- Restore missing public schema tables
-- This will create all the tables that store user data

-- Step 1: Create all essential tables
CREATE TABLE IF NOT EXISTS customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id),
    email TEXT UNIQUE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS youtube_channels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id),
    channel_id TEXT UNIQUE NOT NULL,
    channel_name TEXT,
    channel_url TEXT,
    subscriber_count INTEGER,
    video_count INTEGER,
    last_checked_at TIMESTAMPTZ,
    next_scan_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '12 hours'),
    status TEXT DEFAULT 'active',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS articles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id),
    youtube_channel_id UUID REFERENCES youtube_channels(id),
    title TEXT,
    content TEXT,
    status TEXT DEFAULT 'draft',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS article_previews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    article_id UUID REFERENCES articles(id),
    preview_content TEXT,
    status TEXT DEFAULT 'pending',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS system_config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    config_key TEXT UNIQUE NOT NULL,
    config_value TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS system_controls (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    control_name TEXT UNIQUE NOT NULL,
    control_value TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS custom_instructions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id),
    instruction_type TEXT NOT NULL,
    instruction_content TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS owner_config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_user_id UUID REFERENCES auth.users(id) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS platform_api_keys (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    platform_name TEXT NOT NULL,
    api_key TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Step 2: Create essential functions
CREATE OR REPLACE FUNCTION parse_duration_to_seconds(duration_text TEXT)
RETURNS INTEGER AS $$
DECLARE
    hours INTEGER := 0;
    minutes INTEGER := 0;
    seconds INTEGER := 0;
    parts TEXT[];
    part TEXT;
    value INTEGER;
BEGIN
    IF duration_text IS NULL OR duration_text = '' THEN
        RETURN 0;
    END IF;

    duration_text := REPLACE(duration_text, 'PT', '');
    parts := string_to_array(duration_text, 'T');

    FOREACH part IN ARRAY parts
    LOOP
        IF part LIKE '%H' THEN
            value := CAST(REPLACE(part, 'H', '') AS INTEGER);
            hours := value;
        ELSIF part LIKE '%M' THEN
            value := CAST(REPLACE(part, 'M', '') AS INTEGER);
            minutes := value;
        ELSIF part LIKE '%S' THEN
            value := CAST(REPLACE(part, 'S', '') AS INTEGER);
            seconds := value;
        END IF;
    END LOOP;

    RETURN (hours * 3600) + (minutes * 60) + seconds;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

CREATE OR REPLACE FUNCTION get_active_cron_jobs()
RETURNS TABLE (
    job_id BIGINT,
    job_name TEXT,
    schedule TEXT,
    command TEXT,
    active BOOLEAN,
    last_run TIMESTAMPTZ,
    next_run TIMESTAMPTZ
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        j.jobid,
        j.jobname::TEXT,
        j.schedule::TEXT,
        j.command::TEXT,
        j.active,
        j.last_run,
        j.next_run
    FROM cron.job j
    WHERE j.active = true
    ORDER BY j.jobname;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 3: Insert default system configuration
INSERT INTO system_config (config_key, config_value) VALUES
('youtube_api_enabled', 'true'),
('article_generation_enabled', 'true'),
('system_health_monitor_enabled', 'true'),
('cron_jobs_enabled', 'true')
ON CONFLICT (config_key) DO NOTHING;

INSERT INTO system_controls (control_name, control_value, is_active) VALUES
('youtube_monitoring', 'enabled', true),
('article_pipeline', 'enabled', true),
('cron_jobs', 'enabled', true),
('system_health_monitor', 'enabled', true)
ON CONFLICT (control_name) DO NOTHING;

-- Step 4: Insert default API keys (you'll need to update these)
INSERT INTO platform_api_keys (platform_name, api_key, is_active) VALUES
('youtube', 'YOUR_YOUTUBE_API_KEY_HERE', true),
('openai', 'YOUR_OPENAI_API_KEY_HERE', true)
ON CONFLICT (platform_name) DO NOTHING;

-- Step 5: Fix current user access
DO $$
DECLARE
    current_user_id UUID;
    current_user_email TEXT;
BEGIN
    current_user_id := auth.uid();
    current_user_email := auth.email();
    
    IF current_user_id IS NOT NULL THEN
        RAISE NOTICE 'Current user: % (%)', current_user_email, current_user_id;
        
        -- Ensure customer record exists
        IF NOT EXISTS (SELECT 1 FROM customers WHERE user_id = current_user_id) THEN
            INSERT INTO customers (user_id, email, created_at, updated_at)
            VALUES (current_user_id, current_user_email, NOW(), NOW());
            RAISE NOTICE 'Customer record created for %', current_user_email;
        END IF;
        
        -- Ensure owner access exists
        IF NOT EXISTS (SELECT 1 FROM owner_config WHERE owner_user_id = current_user_id) THEN
            INSERT INTO owner_config (owner_user_id, created_at, updated_at)
            VALUES (current_user_id, NOW(), NOW());
            RAISE NOTICE 'Owner access created for %', current_user_email;
        END IF;
        
    ELSE
        RAISE NOTICE 'No user logged in - please log in first';
    END IF;
END $$;

-- Step 6: Enable RLS and create policies
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE youtube_channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE article_previews ENABLE ROW LEVEL SECURITY;
ALTER TABLE custom_instructions ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
DROP POLICY IF EXISTS "Users can view their own customer data" ON customers;
CREATE POLICY "Users can view their own customer data" ON customers
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view their own youtube channels" ON youtube_channels;
CREATE POLICY "Users can view their own youtube channels" ON youtube_channels
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view their own articles" ON articles;
CREATE POLICY "Users can view their own articles" ON articles
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view their own article previews" ON article_previews;
CREATE POLICY "Users can view their own article previews" ON article_previews
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM articles 
            WHERE articles.id = article_previews.article_id 
            AND articles.user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Users can view their own custom instructions" ON custom_instructions;
CREATE POLICY "Users can view their own custom instructions" ON custom_instructions
    FOR SELECT USING (auth.uid() = user_id);

-- Step 7: Grant permissions
GRANT EXECUTE ON FUNCTION parse_duration_to_seconds(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION parse_duration_to_seconds(TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION get_active_cron_jobs() TO authenticated;
GRANT EXECUTE ON FUNCTION get_active_cron_jobs() TO service_role;

GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- Step 8: Show verification results
SELECT 'Tables and functions created successfully' as status;

SELECT 
    'Tables created' as check_type,
    COUNT(*) as count
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('customers', 'youtube_channels', 'articles', 'article_previews', 'system_config', 'system_controls', 'custom_instructions', 'owner_config', 'platform_api_keys');
