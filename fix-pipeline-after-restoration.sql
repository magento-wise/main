-- Fix pipeline components after database restoration
-- This ensures all necessary tables, functions, and configurations are in place

-- Step 1: Check and create missing essential tables
CREATE TABLE IF NOT EXISTS youtube_channels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id),
    channel_id TEXT UNIQUE NOT NULL,
    channel_name TEXT,
    channel_url TEXT,
    subscriber_count INTEGER,
    video_count INTEGER,
    last_checked_at TIMESTAMPTZ,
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
    unit TEXT;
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

-- Step 3: Create get_active_cron_jobs function if it doesn't exist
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

-- Step 6: Grant permissions
GRANT EXECUTE ON FUNCTION parse_duration_to_seconds(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION parse_duration_to_seconds(TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION get_active_cron_jobs() TO authenticated;
GRANT EXECUTE ON FUNCTION get_active_cron_jobs() TO service_role;

-- Step 7: Enable RLS and create policies
ALTER TABLE youtube_channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE article_previews ENABLE ROW LEVEL SECURITY;
ALTER TABLE custom_instructions ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view their own youtube channels" ON youtube_channels
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can view their own articles" ON articles
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can view their own article previews" ON article_previews
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM articles 
            WHERE articles.id = article_previews.article_id 
            AND articles.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can view their own custom instructions" ON custom_instructions
    FOR SELECT USING (auth.uid() = user_id);

-- Step 8: Verify the setup
SELECT 'Pipeline setup verification' as step;

SELECT 
    'Tables created' as check_type,
    COUNT(*) as count
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('youtube_channels', 'articles', 'article_previews', 'system_config', 'system_controls', 'custom_instructions');

SELECT 
    'Functions created' as check_type,
    COUNT(*) as count
FROM information_schema.routines 
WHERE routine_schema = 'public' 
AND routine_name IN ('parse_duration_to_seconds', 'get_active_cron_jobs');

SELECT 'Pipeline restoration completed successfully' as status;
