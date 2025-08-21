-- Add scan scheduling columns to youtube_channels table
-- This migration adds columns needed for the real cron-based YouTube scan system

-- Add next_scan_at column for scheduling
ALTER TABLE youtube_channels 
ADD COLUMN IF NOT EXISTS next_scan_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '12 hours');

-- Add scan_frequency_minutes column (defaults to user's plan frequency)
ALTER TABLE youtube_channels 
ADD COLUMN IF NOT EXISTS scan_frequency_minutes INTEGER DEFAULT 720; -- 12 hours default

-- Add is_scanning flag to prevent overlapping scans
ALTER TABLE youtube_channels 
ADD COLUMN IF NOT EXISTS is_scanning BOOLEAN DEFAULT FALSE;

-- Add scan timing columns for tracking
ALTER TABLE youtube_channels 
ADD COLUMN IF NOT EXISTS scan_started_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE youtube_channels 
ADD COLUMN IF NOT EXISTS scan_completed_at TIMESTAMP WITH TIME ZONE;

-- Add retry tracking columns
ALTER TABLE youtube_channels 
ADD COLUMN IF NOT EXISTS retry_attempts INTEGER DEFAULT 0;
ALTER TABLE youtube_channels 
ADD COLUMN IF NOT EXISTS next_retry_at TIMESTAMP WITH TIME ZONE;

-- Update existing channels to have proper next_scan_at values
UPDATE youtube_channels 
SET next_scan_at = COALESCE(last_checked_at, created_at) + INTERVAL '12 hours'
WHERE next_scan_at IS NULL;

-- Create index for efficient scanning queries
CREATE INDEX IF NOT EXISTS idx_youtube_channels_scan_schedule 
ON youtube_channels (active_status, is_scanning, next_scan_at) 
WHERE active_status = true;

-- Create index for retry logic
CREATE INDEX IF NOT EXISTS idx_youtube_channels_retry 
ON youtube_channels (active_status, retry_attempts, next_retry_at) 
WHERE active_status = true;

-- Add comment explaining the scan scheduling system
COMMENT ON COLUMN youtube_channels.next_scan_at IS 'Timestamp when this channel should be scanned next';
COMMENT ON COLUMN youtube_channels.scan_frequency_minutes IS 'Scan frequency in minutes (based on user plan)';
COMMENT ON COLUMN youtube_channels.is_scanning IS 'Flag to prevent overlapping scans for the same channel';
COMMENT ON COLUMN youtube_channels.scan_started_at IS 'When the current scan started';
COMMENT ON COLUMN youtube_channels.scan_completed_at IS 'When the current scan completed';
COMMENT ON COLUMN youtube_channels.retry_attempts IS 'Number of failed scan attempts';
COMMENT ON COLUMN youtube_channels.next_retry_at IS 'When to retry after a failed scan'; 