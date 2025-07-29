-- Create YouTube API logs table for usage investigation
CREATE TABLE IF NOT EXISTS youtube_api_logs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    timestamp TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    endpoint TEXT NOT NULL,
    quota_cost INTEGER NOT NULL DEFAULT 1,
    function_name TEXT NOT NULL,
    status_code INTEGER,
    response_time_ms INTEGER,
    user_id UUID REFERENCES auth.users(id),
    session_id TEXT,
    success BOOLEAN NOT NULL DEFAULT true,
    error_message TEXT,
    call_stack TEXT,
    video_id TEXT,
    channel_id TEXT,
    request_params JSONB,
    response_size INTEGER,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_youtube_api_logs_timestamp ON youtube_api_logs(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_youtube_api_logs_function_name ON youtube_api_logs(function_name);
CREATE INDEX IF NOT EXISTS idx_youtube_api_logs_success ON youtube_api_logs(success);
CREATE INDEX IF NOT EXISTS idx_youtube_api_logs_user_id ON youtube_api_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_youtube_api_logs_endpoint ON youtube_api_logs(endpoint);

-- Create view for aggregated usage metrics
CREATE OR REPLACE VIEW youtube_usage_metrics AS
SELECT 
    DATE_TRUNC('hour', timestamp) as hour,
    DATE_TRUNC('day', timestamp) as day,
    function_name,
    endpoint,
    COUNT(*) as total_calls,
    SUM(quota_cost) as total_quota_cost,
    AVG(response_time_ms) as avg_response_time,
    COUNT(*) FILTER (WHERE success = true) as successful_calls,
    COUNT(*) FILTER (WHERE success = false) as failed_calls,
    ROUND((COUNT(*) FILTER (WHERE success = true)::DECIMAL / COUNT(*)) * 100, 2) as success_rate
FROM youtube_api_logs
GROUP BY DATE_TRUNC('hour', timestamp), DATE_TRUNC('day', timestamp), function_name, endpoint;

-- Enable RLS
ALTER TABLE youtube_api_logs ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view their own API logs" ON youtube_api_logs
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "System can insert API logs" ON youtube_api_logs
    FOR INSERT WITH CHECK (true);

-- Grant permissions
GRANT SELECT, INSERT ON youtube_api_logs TO authenticated;
GRANT SELECT ON youtube_usage_metrics TO authenticated;