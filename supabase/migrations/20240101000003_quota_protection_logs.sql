-- Create quota protection logs table
CREATE TABLE IF NOT EXISTS quota_protection_logs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    action_id TEXT NOT NULL,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    action_type TEXT NOT NULL CHECK (action_type IN ('warning', 'disable_background', 'rate_limit', 'emergency_stop', 'manual_override')),
    reason TEXT NOT NULL,
    quota_used INTEGER NOT NULL,
    quota_limit INTEGER NOT NULL,
    percentage DECIMAL(5,2) NOT NULL,
    user_id UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_quota_protection_logs_timestamp ON quota_protection_logs(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_quota_protection_logs_action_type ON quota_protection_logs(action_type);
CREATE INDEX IF NOT EXISTS idx_quota_protection_logs_user_id ON quota_protection_logs(user_id);

-- Add RLS policies
ALTER TABLE quota_protection_logs ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to read protection logs
CREATE POLICY "Users can read quota protection logs" ON quota_protection_logs
    FOR SELECT USING (auth.role() = 'authenticated');

-- Allow service role to insert protection logs
CREATE POLICY "Service can insert quota protection logs" ON quota_protection_logs
    FOR INSERT WITH CHECK (auth.role() = 'service_role' OR auth.role() = 'authenticated');

-- Add some additional system config entries for quota protection
INSERT INTO system_config (key, value, description) VALUES
    ('quota_warning_threshold', '75', 'Percentage threshold for quota usage warnings')
ON CONFLICT (key) DO NOTHING;

INSERT INTO system_config (key, value, description) VALUES
    ('quota_critical_threshold', '90', 'Percentage threshold for critical quota protection')
ON CONFLICT (key) DO NOTHING;

INSERT INTO system_config (key, value, description) VALUES
    ('quota_emergency_threshold', '95', 'Percentage threshold for emergency quota protection')
ON CONFLICT (key) DO NOTHING;

INSERT INTO system_config (key, value, description) VALUES
    ('priority_calls_only', 'false', 'Whether to allow only priority API calls')
ON CONFLICT (key) DO NOTHING;

INSERT INTO system_config (key, value, description) VALUES
    ('quota_protection_enabled', 'true', 'Whether automated quota protection is enabled')
ON CONFLICT (key) DO NOTHING;