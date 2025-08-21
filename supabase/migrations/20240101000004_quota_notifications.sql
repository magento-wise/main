-- Create quota notifications table
CREATE TABLE IF NOT EXISTS quota_notifications (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    notification_id TEXT NOT NULL UNIQUE,
    type TEXT NOT NULL CHECK (type IN ('warning', 'critical', 'emergency', 'protection_activated', 'protection_disabled')),
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    read BOOLEAN NOT NULL DEFAULT FALSE,
    metadata JSONB DEFAULT '{}',
    user_id UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_quota_notifications_timestamp ON quota_notifications(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_quota_notifications_type ON quota_notifications(type);
CREATE INDEX IF NOT EXISTS idx_quota_notifications_read ON quota_notifications(read);
CREATE INDEX IF NOT EXISTS idx_quota_notifications_user_id ON quota_notifications(user_id);

-- Add RLS policies
ALTER TABLE quota_notifications ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to read their notifications
CREATE POLICY "Users can read quota notifications" ON quota_notifications
    FOR SELECT USING (auth.role() = 'authenticated');

-- Allow service role to insert notifications
CREATE POLICY "Service can insert quota notifications" ON quota_notifications
    FOR INSERT WITH CHECK (auth.role() = 'service_role' OR auth.role() = 'authenticated');

-- Allow users to update their own notifications (mark as read)
CREATE POLICY "Users can update quota notifications" ON quota_notifications
    FOR UPDATE USING (auth.role() = 'authenticated');

-- Create function to automatically update updated_at
CREATE OR REPLACE FUNCTION update_quota_notifications_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for updated_at
CREATE TRIGGER quota_notifications_updated_at
    BEFORE UPDATE ON quota_notifications
    FOR EACH ROW
    EXECUTE FUNCTION update_quota_notifications_updated_at();