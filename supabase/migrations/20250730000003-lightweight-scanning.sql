-- Lightweight YouTube Scanning System
-- This migration adds columns and tables needed for the lightweight scanning approach

-- Add lightweight scanning columns to youtube_channels table
ALTER TABLE youtube_channels 
ADD COLUMN IF NOT EXISTS scan_priority TEXT DEFAULT 'MEDIUM' CHECK (scan_priority IN ('HIGH', 'MEDIUM', 'LOW')),
ADD COLUMN IF NOT EXISTS last_scanned_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS last_video_published_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS pause_reason TEXT,
ADD COLUMN IF NOT EXISTS scan_enabled BOOLEAN DEFAULT true;

-- Create youtube_videos table for storing video details
CREATE TABLE IF NOT EXISTS youtube_videos (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  video_id TEXT NOT NULL UNIQUE,
  channel_id UUID REFERENCES youtube_channels(id) ON DELETE CASCADE,
  title TEXT,
  description TEXT,
  published_at TIMESTAMP WITH TIME ZONE,
  thumbnail_url TEXT,
  duration TEXT,
  view_count INTEGER DEFAULT 0,
  like_count INTEGER DEFAULT 0,
  status TEXT DEFAULT 'new' CHECK (status IN ('new', 'processing', 'completed', 'failed')),
  transcription_status TEXT DEFAULT 'pending' CHECK (transcription_status IN ('pending', 'processing', 'completed', 'failed')),
  preview_status TEXT DEFAULT 'pending' CHECK (preview_status IN ('pending', 'processing', 'completed', 'failed')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create article_queue table for processing queue
CREATE TABLE IF NOT EXISTS article_queue (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  video_id TEXT REFERENCES youtube_videos(video_id) ON DELETE CASCADE,
  channel_id UUID REFERENCES youtube_channels(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'queued' CHECK (status IN ('queued', 'processing', 'completed', 'failed')),
  priority TEXT DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  retry_count INTEGER DEFAULT 0,
  max_retries INTEGER DEFAULT 3,
  error_message TEXT,
  processing_started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create scan_log table for tracking scan activities
CREATE TABLE IF NOT EXISTS scan_log (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  channel_id UUID REFERENCES youtube_channels(id) ON DELETE CASCADE,
  scan_type TEXT DEFAULT 'lightweight' CHECK (scan_type IN ('lightweight', 'full', 'manual')),
  scan_result TEXT DEFAULT 'success' CHECK (scan_result IN ('success', 'no_new_videos', 'error', 'quota_exceeded')),
  new_videos_found INTEGER DEFAULT 0,
  api_calls_used INTEGER DEFAULT 1,
  quota_remaining INTEGER,
  error_message TEXT,
  scan_duration_ms INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create indexes for efficient scanning
CREATE INDEX IF NOT EXISTS idx_youtube_channels_scan_priority 
ON youtube_channels (scan_priority, last_scanned_at, active_status) 
WHERE active_status = true AND scan_enabled = true;

CREATE INDEX IF NOT EXISTS idx_youtube_videos_channel_status 
ON youtube_videos (channel_id, status, published_at);

CREATE INDEX IF NOT EXISTS idx_article_queue_status_priority 
ON article_queue (status, priority, created_at);

CREATE INDEX IF NOT EXISTS idx_scan_log_channel_date 
ON scan_log (channel_id, created_at);

-- Create function to update scan priority based on activity
CREATE OR REPLACE FUNCTION update_scan_priority(
  p_channel_id UUID
) RETURNS TEXT AS $$
DECLARE
  v_activity_score DECIMAL(3,2);
  v_recent_videos INTEGER;
  v_new_priority TEXT;
BEGIN
  -- Get channel activity data
  SELECT 
    activity_score,
    COUNT(*) FILTER (WHERE created_at > NOW() - INTERVAL '7 days')
  INTO v_activity_score, v_recent_videos
  FROM youtube_videos 
  WHERE channel_id = p_channel_id;
  
  -- Determine new priority based on activity
  IF v_activity_score > 0.7 OR v_recent_videos > 3 THEN
    v_new_priority := 'HIGH';
  ELSIF v_activity_score > 0.3 OR v_recent_videos > 1 THEN
    v_new_priority := 'MEDIUM';
  ELSE
    v_new_priority := 'LOW';
  END IF;
  
  -- Update channel priority
  UPDATE youtube_channels 
  SET scan_priority = v_new_priority
  WHERE id = p_channel_id;
  
  RETURN v_new_priority;
END;
$$ LANGUAGE plpgsql;

-- Create function to get scan statistics
CREATE OR REPLACE FUNCTION get_scan_statistics(
  p_days_back INTEGER DEFAULT 7
) RETURNS TABLE(
  total_scans INTEGER,
  successful_scans INTEGER,
  failed_scans INTEGER,
  total_new_videos INTEGER,
  average_scan_duration_ms INTEGER,
  total_api_calls INTEGER,
  average_quota_remaining INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(*)::INTEGER as total_scans,
    COUNT(*) FILTER (WHERE scan_result = 'success')::INTEGER as successful_scans,
    COUNT(*) FILTER (WHERE scan_result = 'error')::INTEGER as failed_scans,
    SUM(new_videos_found)::INTEGER as total_new_videos,
    AVG(scan_duration_ms)::INTEGER as average_scan_duration_ms,
    SUM(api_calls_used)::INTEGER as total_api_calls,
    AVG(quota_remaining)::INTEGER as average_quota_remaining
  FROM scan_log 
  WHERE created_at >= CURRENT_DATE - INTERVAL '1 day' * p_days_back;
END;
$$ LANGUAGE plpgsql;

-- Enable RLS on new tables
ALTER TABLE youtube_videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE article_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE scan_log ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Allow authenticated users to view youtube videos"
ON youtube_videos FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow service role to manage youtube videos"
ON youtube_videos FOR ALL TO service_role USING (true);

CREATE POLICY "Allow authenticated users to view article queue"
ON article_queue FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow service role to manage article queue"
ON article_queue FOR ALL TO service_role USING (true);

CREATE POLICY "Allow authenticated users to view scan log"
ON scan_log FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow service role to manage scan log"
ON scan_log FOR ALL TO service_role USING (true);

-- Update existing channels with default scan priorities
UPDATE youtube_channels 
SET scan_priority = 'MEDIUM'
WHERE scan_priority IS NULL; 