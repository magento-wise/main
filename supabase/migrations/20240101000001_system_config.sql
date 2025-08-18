-- Create system configuration table for feature toggles and settings
CREATE TABLE IF NOT EXISTS system_config (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    key TEXT UNIQUE NOT NULL,
    value JSONB NOT NULL,
    description TEXT,
    category TEXT DEFAULT 'general',
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_system_config_key ON system_config(key);
CREATE INDEX IF NOT EXISTS idx_system_config_category ON system_config(category);

-- Insert default YouTube API optimization settings
INSERT INTO system_config (key, value, description, category) VALUES
('background_youtube_fetching_enabled', 'true', 'Enable background YouTube video fetching', 'youtube_api'),
('max_daily_quota_percent', '85', 'Maximum daily quota percentage before protection kicks in', 'youtube_api'),
('rate_limit_calls_per_minute', '60', 'Maximum YouTube API calls per minute', 'youtube_api'),
('smart_cache_enabled', 'true', 'Enable smart caching for YouTube API responses', 'youtube_api'),
('circuit_breaker_enabled', 'true', 'Enable circuit breaker pattern for failed endpoints', 'youtube_api'),
('quota_warning_threshold', '70', 'Quota percentage to trigger warnings', 'youtube_api'),
('quota_critical_threshold', '85', 'Quota percentage to trigger critical alerts', 'youtube_api'),
('quota_emergency_threshold', '95', 'Quota percentage to trigger emergency protection', 'youtube_api')
ON CONFLICT (key) DO NOTHING;

-- Enable RLS
ALTER TABLE system_config ENABLE ROW LEVEL SECURITY;

-- Create RLS policies (admin only for modifications, read for authenticated users)
CREATE POLICY "Authenticated users can read system config" ON system_config
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Only admins can modify system config" ON system_config
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM auth.users 
            WHERE auth.uid() = id 
            AND raw_user_meta_data->>'role' = 'admin'
        )
    );

-- Grant permissions
GRANT SELECT ON system_config TO authenticated;
GRANT ALL ON system_config TO service_role;