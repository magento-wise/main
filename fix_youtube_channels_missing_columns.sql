-- Fix YouTube Channels Missing Columns
-- This script adds the missing columns required for cron job and manual trigger functionality

-- Add missing columns to youtube_channels table
ALTER TABLE youtube_channels 
ADD COLUMN IF NOT EXISTS scan_frequency_minutes INTEGER DEFAULT 720, -- 12 hours default
ADD COLUMN IF NOT EXISTS next_scan_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '12 hours'),
ADD COLUMN IF NOT EXISTS is_scanning BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS scan_started_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS scan_completed_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS retry_attempts INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS next_retry_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS monitoring_status TEXT DEFAULT 'active' CHECK (monitoring_status IN ('active', 'error', 'disabled')),
ADD COLUMN IF NOT EXISTS last_monitoring_error TEXT;

-- Update existing channels to have proper next_scan_at values
UPDATE youtube_channels 
SET next_scan_at = COALESCE(last_checked_at, created_at) + INTERVAL '12 hours'
WHERE next_scan_at IS NULL;

-- Create indexes for efficient scanning queries
CREATE INDEX IF NOT EXISTS idx_youtube_channels_scan_schedule 
ON youtube_channels (active_status, is_scanning, next_scan_at) 
WHERE active_status = true;

CREATE INDEX IF NOT EXISTS idx_youtube_channels_retry 
ON youtube_channels (active_status, retry_attempts, next_retry_at) 
WHERE active_status = true;

-- Add comments explaining the scan scheduling system
COMMENT ON COLUMN youtube_channels.next_scan_at IS 'Timestamp when this channel should be scanned next';
COMMENT ON COLUMN youtube_channels.scan_frequency_minutes IS 'Scan frequency in minutes (based on user plan)';
COMMENT ON COLUMN youtube_channels.is_scanning IS 'Flag to prevent overlapping scans';
COMMENT ON COLUMN youtube_channels.monitoring_status IS 'Current monitoring status: active, error, or disabled';

-- Verify the changes
SELECT 
    'VERIFICATION' as info,
    COUNT(*) as total_channels,
    COUNT(CASE WHEN next_scan_at IS NOT NULL THEN 1 END) as channels_with_next_scan,
    COUNT(CASE WHEN scan_frequency_minutes IS NOT NULL THEN 1 END) as channels_with_frequency,
    COUNT(CASE WHEN monitoring_status = 'active' THEN 1 END) as active_channels
FROM youtube_channels;
