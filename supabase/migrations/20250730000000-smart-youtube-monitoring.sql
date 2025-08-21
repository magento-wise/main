-- Smart YouTube Monitoring System
-- This migration adds intelligent monitoring features to reduce API calls and improve efficiency

-- Add smart monitoring columns to youtube_channels table
ALTER TABLE youtube_channels 
ADD COLUMN IF NOT EXISTS activity_score DECIMAL(3,2) DEFAULT 0.5,
ADD COLUMN IF NOT EXISTS last_video_date TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS average_videos_per_week DECIMAL(5,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS monitoring_priority INTEGER DEFAULT 50,
ADD COLUMN IF NOT EXISTS smart_schedule_enabled BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS next_smart_check TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS consecutive_empty_checks INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_content_found TIMESTAMP WITH TIME ZONE;

-- Create smart monitoring configuration table
CREATE TABLE IF NOT EXISTS smart_monitoring_config (
  id SERIAL PRIMARY KEY,
  enabled BOOLEAN DEFAULT true,
  max_daily_api_calls INTEGER DEFAULT 1000,
  priority_threshold_high INTEGER DEFAULT 80,
  priority_threshold_medium INTEGER DEFAULT 50,
  priority_threshold_low INTEGER DEFAULT 20,
  adaptive_scheduling_enabled BOOLEAN DEFAULT true,
  learning_enabled BOOLEAN DEFAULT true,
  max_consecutive_empty_checks INTEGER DEFAULT 5,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Insert default smart monitoring config
INSERT INTO smart_monitoring_config (
  enabled,
  max_daily_api_calls,
  priority_threshold_high,
  priority_threshold_medium,
  priority_threshold_low,
  adaptive_scheduling_enabled,
  learning_enabled,
  max_consecutive_empty_checks
) VALUES (
  true, 1000, 80, 50, 20, true, true, 5
) ON CONFLICT DO NOTHING;

-- Create channel activity tracking table
CREATE TABLE IF NOT EXISTS channel_activity_log (
  id SERIAL PRIMARY KEY,
  channel_id UUID REFERENCES youtube_channels(id),
  check_date TIMESTAMP WITH TIME ZONE DEFAULT now(),
  videos_found INTEGER DEFAULT 0,
  new_videos INTEGER DEFAULT 0,
  api_calls_used INTEGER DEFAULT 1,
  quota_remaining INTEGER,
  activity_score_change DECIMAL(3,2),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create function to calculate channel priority
CREATE OR REPLACE FUNCTION calculate_channel_priority(
  p_channel_id UUID
) RETURNS INTEGER AS $$
DECLARE
  v_activity_score DECIMAL(3,2);
  v_last_video_date TIMESTAMP WITH TIME ZONE;
  v_average_videos_per_week DECIMAL(5,2);
  v_consecutive_empty_checks INTEGER;
  v_priority INTEGER;
BEGIN
  -- Get channel data
  SELECT 
    activity_score,
    last_video_date,
    average_videos_per_week,
    consecutive_empty_checks
  INTO v_activity_score, v_last_video_date, v_average_videos_per_week, v_consecutive_empty_checks
  FROM youtube_channels 
  WHERE id = p_channel_id;
  
  -- Calculate priority based on multiple factors
  v_priority := 50; -- Base priority
  
  -- Activity score factor (0-100)
  v_priority := v_priority + (v_activity_score * 30);
  
  -- Recent activity factor
  IF v_last_video_date > NOW() - INTERVAL '7 days' THEN
    v_priority := v_priority + 20;
  ELSIF v_last_video_date > NOW() - INTERVAL '30 days' THEN
    v_priority := v_priority + 10;
  END IF;
  
  -- Video frequency factor
  IF v_average_videos_per_week > 3 THEN
    v_priority := v_priority + 15;
  ELSIF v_average_videos_per_week > 1 THEN
    v_priority := v_priority + 10;
  END IF;
  
  -- Penalty for consecutive empty checks
  v_priority := v_priority - (v_consecutive_empty_checks * 5);
  
  -- Ensure priority stays within bounds
  v_priority := GREATEST(10, LEAST(100, v_priority));
  
  RETURN v_priority;
END;
$$ LANGUAGE plpgsql;

-- Create function to calculate next smart check time
CREATE OR REPLACE FUNCTION calculate_next_smart_check(
  p_channel_id UUID
) RETURNS TIMESTAMP WITH TIME ZONE AS $$
DECLARE
  v_priority INTEGER;
  v_last_video_date TIMESTAMP WITH TIME ZONE;
  v_average_videos_per_week DECIMAL(5,2);
  v_consecutive_empty_checks INTEGER;
  v_next_check TIMESTAMP WITH TIME ZONE;
  v_base_interval INTERVAL;
BEGIN
  -- Get channel data
  SELECT 
    last_video_date,
    average_videos_per_week,
    consecutive_empty_checks
  INTO v_last_video_date, v_average_videos_per_week, v_consecutive_empty_checks
  FROM youtube_channels 
  WHERE id = p_channel_id;
  
  -- Calculate priority
  v_priority := calculate_channel_priority(p_channel_id);
  
  -- Determine base interval based on priority
  IF v_priority >= 80 THEN
    v_base_interval := INTERVAL '2 hours'; -- High priority: check every 2 hours
  ELSIF v_priority >= 50 THEN
    v_base_interval := INTERVAL '6 hours'; -- Medium priority: check every 6 hours
  ELSIF v_priority >= 20 THEN
    v_base_interval := INTERVAL '12 hours'; -- Low priority: check every 12 hours
  ELSE
    v_base_interval := INTERVAL '24 hours'; -- Very low priority: check daily
  END IF;
  
  -- Adjust for consecutive empty checks
  IF v_consecutive_empty_checks >= 3 THEN
    v_base_interval := v_base_interval * (1 + (v_consecutive_empty_checks * 0.5));
  END IF;
  
  -- Adjust for video frequency
  IF v_average_videos_per_week > 5 THEN
    v_base_interval := v_base_interval * 0.7; -- More frequent for high-activity channels
  ELSIF v_average_videos_per_week < 0.5 THEN
    v_base_interval := v_base_interval * 1.5; -- Less frequent for low-activity channels
  END IF;
  
  -- Calculate next check time
  v_next_check := NOW() + v_base_interval;
  
  RETURN v_next_check;
END;
$$ LANGUAGE plpgsql;

-- Create function to update channel activity score
CREATE OR REPLACE FUNCTION update_channel_activity_score(
  p_channel_id UUID,
  p_videos_found INTEGER,
  p_new_videos INTEGER
) RETURNS DECIMAL(3,2) AS $$
DECLARE
  v_current_score DECIMAL(3,2);
  v_new_score DECIMAL(3,2);
  v_weight_factor DECIMAL(3,2);
BEGIN
  -- Get current activity score
  SELECT activity_score INTO v_current_score
  FROM youtube_channels 
  WHERE id = p_channel_id;
  
  -- Calculate weight factor based on recent activity
  v_weight_factor := 0.3; -- Base weight for new data
  
  -- Adjust weight based on content found
  IF p_new_videos > 0 THEN
    v_weight_factor := v_weight_factor + 0.2;
  END IF;
  
  -- Calculate new score using exponential moving average
  v_new_score := (v_current_score * (1 - v_weight_factor)) + 
                 (LEAST(1.0, (p_new_videos::DECIMAL / GREATEST(1, p_videos_found))) * v_weight_factor);
  
  -- Update channel activity score
  UPDATE youtube_channels 
  SET 
    activity_score = v_new_score,
    last_content_found = CASE WHEN p_new_videos > 0 THEN NOW() ELSE last_content_found END,
    consecutive_empty_checks = CASE WHEN p_new_videos = 0 THEN consecutive_empty_checks + 1 ELSE 0 END,
    updated_at = NOW()
  WHERE id = p_channel_id;
  
  RETURN v_new_score;
END;
$$ LANGUAGE plpgsql;

-- Create index for efficient smart scheduling queries
CREATE INDEX IF NOT EXISTS idx_youtube_channels_smart_schedule 
ON youtube_channels (next_smart_check, monitoring_priority, active_status) 
WHERE active_status = true AND smart_schedule_enabled = true;

-- Create index for activity tracking
CREATE INDEX IF NOT EXISTS idx_channel_activity_log_channel_date 
ON channel_activity_log (channel_id, check_date);

-- Enable RLS on new tables
ALTER TABLE smart_monitoring_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE channel_activity_log ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Allow authenticated users to view smart monitoring config"
ON smart_monitoring_config FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow authenticated users to view channel activity log"
ON channel_activity_log FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow service role to manage smart monitoring config"
ON smart_monitoring_config FOR ALL TO service_role USING (true);

CREATE POLICY "Allow service role to manage channel activity log"
ON channel_activity_log FOR ALL TO service_role USING (true); 