-- Add tables for pipeline function testing and monitoring

-- Table to store pipeline test results
CREATE TABLE IF NOT EXISTS public.pipeline_test_results (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    test_result JSONB NOT NULL,
    overall_status TEXT NOT NULL CHECK (overall_status IN ('healthy', 'degraded', 'failed')),
    successful_count INTEGER NOT NULL DEFAULT 0,
    failed_count INTEGER NOT NULL DEFAULT 0,
    total_time_ms INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table to store system alerts
CREATE TABLE IF NOT EXISTS public.system_alerts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    alert_type TEXT NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high')),
    details JSONB,
    is_resolved BOOLEAN DEFAULT FALSE,
    resolved_at TIMESTAMP WITH TIME ZONE,
    resolved_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table to store webhook settings for alerts
CREATE TABLE IF NOT EXISTS public.webhook_settings (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    webhook_url TEXT NOT NULL,
    alert_types TEXT[] DEFAULT '{}',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_pipeline_test_results_created_at ON public.pipeline_test_results(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_pipeline_test_results_status ON public.pipeline_test_results(overall_status);
CREATE INDEX IF NOT EXISTS idx_system_alerts_created_at ON public.system_alerts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_system_alerts_type ON public.system_alerts(alert_type);
CREATE INDEX IF NOT EXISTS idx_system_alerts_severity ON public.system_alerts(severity);
CREATE INDEX IF NOT EXISTS idx_system_alerts_resolved ON public.system_alerts(is_resolved);

-- Enable RLS
ALTER TABLE public.pipeline_test_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhook_settings ENABLE ROW LEVEL SECURITY;

-- RLS Policies for pipeline_test_results (admin only)
CREATE POLICY "Service role can access pipeline test results" ON public.pipeline_test_results
    FOR ALL USING (auth.role() = 'service_role');

-- RLS Policies for system_alerts (admin only)
CREATE POLICY "Service role can access system alerts" ON public.system_alerts
    FOR ALL USING (auth.role() = 'service_role');

-- RLS Policies for webhook_settings (admin only)
CREATE POLICY "Service role can access webhook settings" ON public.webhook_settings
    FOR ALL USING (auth.role() = 'service_role');

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_pipeline_test_results_updated_at 
    BEFORE UPDATE ON public.pipeline_test_results 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_system_alerts_updated_at 
    BEFORE UPDATE ON public.system_alerts 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_webhook_settings_updated_at 
    BEFORE UPDATE ON public.webhook_settings 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to get pipeline test statistics
CREATE OR REPLACE FUNCTION get_pipeline_test_stats(
    hours_back INTEGER DEFAULT 24
)
RETURNS TABLE (
    total_tests BIGINT,
    healthy_tests BIGINT,
    degraded_tests BIGINT,
    failed_tests BIGINT,
    avg_response_time_ms NUMERIC,
    success_rate NUMERIC
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        COUNT(*)::BIGINT as total_tests,
        COUNT(CASE WHEN overall_status = 'healthy' THEN 1 END)::BIGINT as healthy_tests,
        COUNT(CASE WHEN overall_status = 'degraded' THEN 1 END)::BIGINT as degraded_tests,
        COUNT(CASE WHEN overall_status = 'failed' THEN 1 END)::BIGINT as failed_tests,
        AVG(total_time_ms)::NUMERIC as avg_response_time_ms,
        (COUNT(CASE WHEN overall_status = 'healthy' THEN 1 END)::NUMERIC / COUNT(*)::NUMERIC * 100) as success_rate
    FROM public.pipeline_test_results
    WHERE created_at >= NOW() - INTERVAL '1 hour' * hours_back;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant permissions
GRANT EXECUTE ON FUNCTION get_pipeline_test_stats(INTEGER) TO service_role; 