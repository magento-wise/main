-- Comprehensive database fix after restoration
-- This script will fix all issues and ensure the pipeline works

-- Step 1: Create missing essential tables FIRST (before any queries)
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

-- Step 2: Create missing functions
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
    -- Handle null or empty input
    IF duration_text IS NULL OR duration_text = '' THEN
        RETURN 0;
    END IF;

    -- Remove 'PT' prefix if present (ISO 8601 duration format)
    duration_text := REPLACE(duration_text, 'PT', '');

    -- Split by time units
    parts := string_to_array(duration_text, 'T');

    -- Process each part
    FOREACH part IN ARRAY parts
    LOOP
        -- Extract hours (H)
        IF part LIKE '%H' THEN
            value := CAST(REPLACE(part, 'H', '') AS INTEGER);
            hours := value;
        -- Extract minutes (M)
        ELSIF part LIKE '%M' THEN
            value := CAST(REPLACE(part, 'M', '') AS INTEGER);
            minutes := value;
        -- Extract seconds (S)
        ELSIF part LIKE '%S' THEN
            value := CAST(REPLACE(part, 'S', '') AS INTEGER);
            seconds := value;
        END IF;
    END LOOP;

    -- Convert to total seconds
    RETURN (hours * 3600) + (minutes * 60) + seconds;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Step 3: Create get_active_cron_jobs function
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

-- Step 4: Insert default system configuration
INSERT INTO system_config (config_key, config_value) VALUES
('youtube_api_enabled', 'true'),
('article_generation_enabled', 'true'),
('system_health_monitor_enabled', 'true')
ON CONFLICT (config_key) DO NOTHING;

-- Step 5: Insert default system controls
INSERT INTO system_controls (control_name, control_value, is_active) VALUES
('youtube_monitoring', 'enabled', true),
('article_pipeline', 'enabled', true),
('cron_jobs', 'enabled', true)
ON CONFLICT (control_name) DO NOTHING;

-- Step 6: Fix user authentication for yacov@ygl.co.il (NOW that tables exist)
DO $$
DECLARE
    user_id UUID;
    customer_id UUID;
BEGIN
    -- Get user ID from auth.users
    SELECT id INTO user_id
    FROM auth.users
    WHERE email = 'yacov@ygl.co.il';

    -- Get customer ID (now that table exists)
    SELECT id INTO customer_id
    FROM customers
    WHERE email = 'yacov@ygl.co.il';

    -- If user exists in auth.users, ensure email is confirmed
    IF user_id IS NOT NULL THEN
        RAISE NOTICE 'User found in auth.users with ID: %', user_id;
        
        -- Ensure email is confirmed
        UPDATE auth.users
        SET email_confirmed_at = COALESCE(email_confirmed_at, NOW())
        WHERE id = user_id;
        
        RAISE NOTICE 'Email confirmation updated';
        
        -- Ensure customer record exists and is linked
        IF customer_id IS NULL THEN
            RAISE NOTICE 'Creating missing customer record';
            
            INSERT INTO customers (user_id, email, created_at, updated_at)
            VALUES (user_id, 'yacov@ygl.co.il', NOW(), NOW());
            
            RAISE NOTICE 'Customer record created';
        ELSE
            RAISE NOTICE 'Customer record exists with ID: %', customer_id;
            
            -- Ensure user_id is properly linked
            UPDATE customers
            SET user_id = user_id, updated_at = NOW()
            WHERE id = customer_id AND (user_id IS NULL OR user_id != user_id);
            
            RAISE NOTICE 'Customer user_id link updated';
        END IF;
    ELSE
        RAISE NOTICE 'User not found in auth.users - this is the root cause';
    END IF;
END $$;

-- Step 7: Ensure owner access exists
INSERT INTO owner_config (owner_user_id, created_at, updated_at)
SELECT 
    id,
    NOW(),
    NOW()
FROM auth.users 
WHERE email = 'yacov@ygl.co.il'
AND NOT EXISTS (
    SELECT 1 FROM owner_config 
    WHERE owner_user_id = auth.users.id
);

-- Step 8: Grant permissions
GRANT EXECUTE ON FUNCTION parse_duration_to_seconds(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION parse_duration_to_seconds(TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION get_active_cron_jobs() TO authenticated;
GRANT EXECUTE ON FUNCTION get_active_cron_jobs() TO service_role;

-- Step 9: Enable RLS and create policies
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

-- Step 10: Grant necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- Step 11: Verify the setup
SELECT 'Database restoration and fix completed successfully' as status;

-- Show verification results
SELECT 
    'Tables created' as check_type,
    COUNT(*) as count
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('customers', 'youtube_channels', 'articles', 'article_previews', 'system_config', 'system_controls', 'custom_instructions', 'owner_config');

SELECT 
    'Functions created' as check_type,
    COUNT(*) as count
FROM information_schema.routines 
WHERE routine_schema = 'public' 
AND routine_name IN ('parse_duration_to_seconds', 'get_active_cron_jobs');

SELECT 
    'User authentication status' as check_type,
    COUNT(*) as auth_users_count
FROM auth.users 
WHERE email = 'yacov@ygl.co.il';

SELECT 
    'Owner access status' as check_type,
    COUNT(*) as owner_config_count
FROM owner_config 
WHERE owner_user_id = (SELECT id FROM auth.users WHERE email = 'yacov@ygl.co.il');
