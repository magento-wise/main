-- Add scheduled reports functionality
-- Migration for reports and export system

-- Create scheduled_reports table
CREATE TABLE IF NOT EXISTS scheduled_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    type TEXT NOT NULL CHECK (type IN ('salesperson', 'team')),
    filters JSONB NOT NULL DEFAULT '{}',
    export_options JSONB NOT NULL DEFAULT '{}',
    recipients TEXT[] NOT NULL DEFAULT '{}',
    frequency TEXT NOT NULL CHECK (frequency IN ('daily', 'weekly', 'monthly')),
    is_active BOOLEAN DEFAULT true,
    created_by UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    last_run_at TIMESTAMP WITH TIME ZONE,
    next_run_at TIMESTAMP WITH TIME ZONE NOT NULL,
    run_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT scheduled_reports_name_length CHECK (char_length(name) >= 1 AND char_length(name) <= 100),
    CONSTRAINT scheduled_reports_recipients_not_empty CHECK (array_length(recipients, 1) > 0)
);

-- Create report_executions table to track report generation history
CREATE TABLE IF NOT EXISTS report_executions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    scheduled_report_id UUID REFERENCES scheduled_reports(id) ON DELETE CASCADE,
    status TEXT NOT NULL CHECK (status IN ('pending', 'running', 'completed', 'failed')),
    started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    completed_at TIMESTAMP WITH TIME ZONE,
    file_url TEXT,
    file_size_bytes BIGINT,
    error_message TEXT,
    execution_time_ms INTEGER,
    recipients_sent TEXT[],
    metadata JSONB DEFAULT '{}',
    
    -- Indexes for performance
    INDEX idx_report_executions_scheduled_report_id (scheduled_report_id),
    INDEX idx_report_executions_status (status),
    INDEX idx_report_executions_started_at (started_at DESC)
);

-- Create report_templates table for custom templates
CREATE TABLE IF NOT EXISTS report_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    template_type TEXT NOT NULL CHECK (template_type IN ('salesperson', 'team', 'custom')),
    sections JSONB NOT NULL DEFAULT '[]',
    layout_config JSONB DEFAULT '{}',
    styling_config JSONB DEFAULT '{}',
    is_system_template BOOLEAN DEFAULT false,
    created_by UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    is_active BOOLEAN DEFAULT true,
    usage_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT report_templates_name_length CHECK (char_length(name) >= 1 AND char_length(name) <= 100)
);

-- Create export_history table to track all exports
CREATE TABLE IF NOT EXISTS export_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    report_type TEXT NOT NULL,
    export_format TEXT NOT NULL CHECK (export_format IN ('pdf', 'excel', 'csv', 'json')),
    filters_used JSONB DEFAULT '{}',
    export_options JSONB DEFAULT '{}',
    file_url TEXT,
    file_size_bytes BIGINT,
    generation_time_ms INTEGER,
    download_count INTEGER DEFAULT 0,
    expires_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Indexes for performance
    INDEX idx_export_history_user_id (user_id),
    INDEX idx_export_history_created_at (created_at DESC),
    INDEX idx_export_history_expires_at (expires_at)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_scheduled_reports_created_by ON scheduled_reports(created_by);
CREATE INDEX IF NOT EXISTS idx_scheduled_reports_next_run_at ON scheduled_reports(next_run_at) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_scheduled_reports_frequency ON scheduled_reports(frequency);
CREATE INDEX IF NOT EXISTS idx_scheduled_reports_organization_id ON scheduled_reports(organization_id);

CREATE INDEX IF NOT EXISTS idx_report_templates_created_by ON report_templates(created_by);
CREATE INDEX IF NOT EXISTS idx_report_templates_template_type ON report_templates(template_type);
CREATE INDEX IF NOT EXISTS idx_report_templates_is_system ON report_templates(is_system_template);

-- Add updated_at triggers
CREATE TRIGGER update_scheduled_reports_updated_at 
    BEFORE UPDATE ON scheduled_reports 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_report_templates_updated_at 
    BEFORE UPDATE ON report_templates 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Enable Row Level Security
ALTER TABLE scheduled_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_executions ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE export_history ENABLE ROW LEVEL SECURITY;

-- RLS Policies for scheduled_reports
CREATE POLICY "Users can view their own scheduled reports" ON scheduled_reports
    FOR SELECT USING (auth.uid() = created_by);

CREATE POLICY "Users can insert their own scheduled reports" ON scheduled_reports
    FOR INSERT WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users can update their own scheduled reports" ON scheduled_reports
    FOR UPDATE USING (auth.uid() = created_by);

CREATE POLICY "Users can delete their own scheduled reports" ON scheduled_reports
    FOR DELETE USING (auth.uid() = created_by);

-- RLS Policies for report_executions
CREATE POLICY "Users can view executions of their scheduled reports" ON report_executions
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM scheduled_reports 
            WHERE scheduled_reports.id = report_executions.scheduled_report_id 
            AND scheduled_reports.created_by = auth.uid()
        )
    );

CREATE POLICY "System can manage report executions" ON report_executions
    FOR ALL USING (true); -- System needs full access for background processing

-- RLS Policies for report_templates
CREATE POLICY "Users can view system templates and their own templates" ON report_templates
    FOR SELECT USING (is_system_template = true OR auth.uid() = created_by);

CREATE POLICY "Users can insert their own templates" ON report_templates
    FOR INSERT WITH CHECK (auth.uid() = created_by AND is_system_template = false);

CREATE POLICY "Users can update their own templates" ON report_templates
    FOR UPDATE USING (auth.uid() = created_by AND is_system_template = false);

CREATE POLICY "Users can delete their own templates" ON report_templates
    FOR DELETE USING (auth.uid() = created_by AND is_system_template = false);

-- RLS Policies for export_history
CREATE POLICY "Users can view their own export history" ON export_history
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own export history" ON export_history
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Insert default system templates
INSERT INTO report_templates (name, description, template_type, sections, is_system_template) VALUES
(
    'Standard Report',
    'Basic performance metrics and call summaries',
    'salesperson',
    '["overview", "performance_metrics", "call_list", "recommendations"]',
    true
),
(
    'Executive Summary',
    'High-level overview for management',
    'team',
    '["key_metrics", "trends", "top_performers", "action_items"]',
    true
),
(
    'Detailed Analysis',
    'Comprehensive analysis with all available data',
    'salesperson',
    '["overview", "performance_metrics", "technique_analysis", "objection_handling", "call_transcripts", "recommendations", "trends"]',
    true
),
(
    'Team Performance Dashboard',
    'Team-wide metrics and comparisons',
    'team',
    '["team_overview", "individual_rankings", "technique_usage", "improvement_areas", "best_practices"]',
    true
);

-- Create helpful views

-- View for report execution statistics
CREATE OR REPLACE VIEW report_execution_stats AS
SELECT 
    sr.id as scheduled_report_id,
    sr.name as report_name,
    sr.frequency,
    COUNT(re.id) as total_executions,
    COUNT(CASE WHEN re.status = 'completed' THEN 1 END) as successful_executions,
    COUNT(CASE WHEN re.status = 'failed' THEN 1 END) as failed_executions,
    AVG(re.execution_time_ms) as avg_execution_time,
    MAX(re.completed_at) as last_successful_run,
    sr.next_run_at
FROM scheduled_reports sr
LEFT JOIN report_executions re ON sr.id = re.scheduled_report_id
WHERE sr.is_active = true
GROUP BY sr.id, sr.name, sr.frequency, sr.next_run_at
ORDER BY sr.next_run_at;

-- View for export usage analytics
CREATE OR REPLACE VIEW export_usage_analytics AS
SELECT 
    DATE_TRUNC('day', created_at) as date,
    export_format,
    report_type,
    COUNT(*) as export_count,
    AVG(generation_time_ms) as avg_generation_time,
    SUM(file_size_bytes) as total_file_size,
    COUNT(DISTINCT user_id) as unique_users
FROM export_history
WHERE created_at >= CURRENT_DATE - INTERVAL '90 days'
GROUP BY DATE_TRUNC('day', created_at), export_format, report_type
ORDER BY date DESC, export_count DESC;

-- Function to get next scheduled reports
CREATE OR REPLACE FUNCTION get_next_scheduled_reports(limit_param INTEGER DEFAULT 10)
RETURNS TABLE(
    report_id UUID,
    report_name TEXT,
    report_type TEXT,
    next_run_at TIMESTAMP WITH TIME ZONE,
    frequency TEXT,
    created_by UUID
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        sr.id as report_id,
        sr.name as report_name,
        sr.type as report_type,
        sr.next_run_at,
        sr.frequency,
        sr.created_by
    FROM scheduled_reports sr
    WHERE sr.is_active = true
        AND sr.next_run_at <= NOW() + INTERVAL '1 hour'
    ORDER BY sr.next_run_at
    LIMIT limit_param;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to update scheduled report next run time
CREATE OR REPLACE FUNCTION update_scheduled_report_next_run(
    report_id_param UUID,
    execution_status_param TEXT
)
RETURNS VOID AS $$
DECLARE
    report_frequency TEXT;
    current_next_run TIMESTAMP WITH TIME ZONE;
    new_next_run TIMESTAMP WITH TIME ZONE;
BEGIN
    -- Get current report details
    SELECT frequency, next_run_at INTO report_frequency, current_next_run
    FROM scheduled_reports
    WHERE id = report_id_param;
    
    -- Calculate next run time based on frequency
    CASE report_frequency
        WHEN 'daily' THEN
            new_next_run := current_next_run + INTERVAL '1 day';
        WHEN 'weekly' THEN
            new_next_run := current_next_run + INTERVAL '1 week';
        WHEN 'monthly' THEN
            new_next_run := current_next_run + INTERVAL '1 month';
        ELSE
            new_next_run := current_next_run + INTERVAL '1 day';
    END CASE;
    
    -- Update the scheduled report
    UPDATE scheduled_reports
    SET 
        next_run_at = new_next_run,
        last_run_at = NOW(),
        run_count = run_count + 1,
        updated_at = NOW()
    WHERE id = report_id_param;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to clean up old export files
CREATE OR REPLACE FUNCTION cleanup_old_exports()
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    -- Delete export history records older than 90 days or expired
    DELETE FROM export_history 
    WHERE created_at < CURRENT_DATE - INTERVAL '90 days'
       OR (expires_at IS NOT NULL AND expires_at < NOW());
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    
    -- Delete old report execution records (keep last 100 per scheduled report)
    DELETE FROM report_executions
    WHERE id NOT IN (
        SELECT id FROM (
            SELECT id, ROW_NUMBER() OVER (
                PARTITION BY scheduled_report_id 
                ORDER BY started_at DESC
            ) as rn
            FROM report_executions
        ) ranked
        WHERE rn <= 100
    );
    
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON scheduled_reports TO authenticated;
GRANT ALL ON report_executions TO authenticated;
GRANT ALL ON report_templates TO authenticated;
GRANT ALL ON export_history TO authenticated;
GRANT SELECT ON report_execution_stats TO authenticated;
GRANT SELECT ON export_usage_analytics TO authenticated;

-- Grant execute permissions on functions
GRANT EXECUTE ON FUNCTION get_next_scheduled_reports(INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION update_scheduled_report_next_run(UUID, TEXT) TO authenticated;