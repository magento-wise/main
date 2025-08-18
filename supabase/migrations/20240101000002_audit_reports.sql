-- Create audit reports table
CREATE TABLE IF NOT EXISTS youtube_audit_reports (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    audit_id TEXT UNIQUE NOT NULL,
    report_data JSONB NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Create system notifications table for alerts
CREATE TABLE IF NOT EXISTS system_notifications (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    type TEXT NOT NULL,
    severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    data JSONB,
    read BOOLEAN DEFAULT FALSE,
    user_id UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_youtube_audit_reports_audit_id ON youtube_audit_reports(audit_id);
CREATE INDEX IF NOT EXISTS idx_youtube_audit_reports_created_at ON youtube_audit_reports(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_system_notifications_type ON system_notifications(type);
CREATE INDEX IF NOT EXISTS idx_system_notifications_severity ON system_notifications(severity);
CREATE INDEX IF NOT EXISTS idx_system_notifications_created_at ON system_notifications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_system_notifications_user_id ON system_notifications(user_id);

-- Enable RLS
ALTER TABLE youtube_audit_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_notifications ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for audit reports
CREATE POLICY "Authenticated users can read audit reports" ON youtube_audit_reports
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "System can insert audit reports" ON youtube_audit_reports
    FOR INSERT WITH CHECK (true);

-- Create RLS policies for notifications
CREATE POLICY "Users can read their own notifications" ON system_notifications
    FOR SELECT USING (
        user_id IS NULL OR user_id = auth.uid() OR
        EXISTS (
            SELECT 1 FROM auth.users 
            WHERE auth.uid() = id 
            AND raw_user_meta_data->>'role' = 'admin'
        )
    );

CREATE POLICY "System can insert notifications" ON system_notifications
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Users can update their own notifications" ON system_notifications
    FOR UPDATE USING (user_id = auth.uid());

-- Grant permissions
GRANT SELECT, INSERT ON youtube_audit_reports TO authenticated;
GRANT SELECT, INSERT, UPDATE ON system_notifications TO authenticated;
GRANT ALL ON youtube_audit_reports TO service_role;
GRANT ALL ON system_notifications TO service_role;