-- Create report templates table
CREATE TABLE IF NOT EXISTS report_templates (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    template_type VARCHAR(50) NOT NULL CHECK (template_type IN ('individual', 'team', 'summary', 'detailed', 'custom')),
    sections JSONB NOT NULL DEFAULT '[]',
    filters JSONB NOT NULL DEFAULT '{}',
    format_options JSONB NOT NULL DEFAULT '{}',
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    is_public BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_report_templates_user_id ON report_templates(user_id);
CREATE INDEX idx_report_templates_template_type ON report_templates(template_type);
CREATE INDEX idx_report_templates_is_public ON report_templates(is_public);
CREATE INDEX idx_report_templates_created_at ON report_templates(created_at);

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_report_templates_updated_at 
    BEFORE UPDATE ON report_templates 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Enable RLS
ALTER TABLE report_templates ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view their own templates and public templates" ON report_templates
    FOR SELECT USING (
        auth.uid() = user_id OR is_public = true
    );

CREATE POLICY "Users can insert their own templates" ON report_templates
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own templates" ON report_templates
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own templates" ON report_templates
    FOR DELETE USING (auth.uid() = user_id);

-- Insert some default templates
INSERT INTO report_templates (name, description, template_type, sections, filters, format_options, user_id, is_public) VALUES
(
    'Executive Summary',
    'High-level overview for management with key metrics and trends',
    'summary',
    '[
        {
            "id": "summary_1",
            "title": "Key Performance Metrics",
            "type": "summary",
            "config": {},
            "order": 1,
            "enabled": true
        },
        {
            "id": "chart_1",
            "title": "Performance Trends",
            "type": "chart",
            "config": {},
            "order": 2,
            "enabled": true
        },
        {
            "id": "recommendations_1",
            "title": "Top Recommendations",
            "type": "recommendations",
            "config": {},
            "order": 3,
            "enabled": true
        }
    ]',
    '{"dateFrom": "", "dateTo": "", "includeTranscriptions": false, "includeRecommendations": true, "includeAnalytics": true}',
    '{"include_charts": true, "include_raw_data": false, "page_orientation": "portrait", "font_size": "medium"}',
    '00000000-0000-0000-0000-000000000000',
    true
),
(
    'Detailed Analysis',
    'Comprehensive report with all available data and insights',
    'detailed',
    '[
        {
            "id": "summary_1",
            "title": "Executive Summary",
            "type": "summary",
            "config": {},
            "order": 1,
            "enabled": true
        },
        {
            "id": "chart_1",
            "title": "Analytics & Trends",
            "type": "chart",
            "config": {},
            "order": 2,
            "enabled": true
        },
        {
            "id": "table_1",
            "title": "Call Details",
            "type": "table",
            "config": {},
            "order": 3,
            "enabled": true
        },
        {
            "id": "recommendations_1",
            "title": "Recommendations & Insights",
            "type": "recommendations",
            "config": {},
            "order": 4,
            "enabled": true
        },
        {
            "id": "transcriptions_1",
            "title": "Call Transcriptions",
            "type": "transcriptions",
            "config": {},
            "order": 5,
            "enabled": false
        }
    ]',
    '{"dateFrom": "", "dateTo": "", "includeTranscriptions": true, "includeRecommendations": true, "includeAnalytics": true}',
    '{"include_charts": true, "include_raw_data": true, "page_orientation": "landscape", "font_size": "small"}',
    '00000000-0000-0000-0000-000000000000',
    true
),
(
    'Individual Performance',
    'Focused report for individual salesperson performance review',
    'individual',
    '[
        {
            "id": "summary_1",
            "title": "Performance Overview",
            "type": "summary",
            "config": {},
            "order": 1,
            "enabled": true
        },
        {
            "id": "chart_1",
            "title": "Progress Charts",
            "type": "chart",
            "config": {},
            "order": 2,
            "enabled": true
        },
        {
            "id": "recommendations_1",
            "title": "Personal Recommendations",
            "type": "recommendations",
            "config": {},
            "order": 3,
            "enabled": true
        },
        {
            "id": "text_1",
            "title": "Performance Notes",
            "type": "text",
            "config": {"content": "Additional notes and observations about performance can be added here."},
            "order": 4,
            "enabled": true
        }
    ]',
    '{"dateFrom": "", "dateTo": "", "includeTranscriptions": false, "includeRecommendations": true, "includeAnalytics": true}',
    '{"include_charts": true, "include_raw_data": false, "page_orientation": "portrait", "font_size": "medium"}',
    '00000000-0000-0000-0000-000000000000',
    true
);

-- Add comment
COMMENT ON TABLE report_templates IS 'Stores customizable report templates for sales call analysis reports';