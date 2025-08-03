-- Smart Channel Selection Function
-- This function intelligently selects channels for monitoring based on priority and scheduling

CREATE OR REPLACE FUNCTION get_channels_for_smart_monitoring(
  p_max_channels INTEGER DEFAULT 10,
  p_max_priority INTEGER DEFAULT 100
) RETURNS TABLE(
  id UUID,
  channel_id TEXT,
  channel_name TEXT,
  customer_id UUID,
  priority INTEGER,
  next_check TIMESTAMP WITH TIME ZONE,
  activity_score DECIMAL(3,2),
  consecutive_empty_checks INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    yc.id,
    yc.channel_id,
    yc.channel_name,
    yc.customer_id,
    yc.monitoring_priority,
    yc.next_smart_check,
    yc.activity_score,
    yc.consecutive_empty_checks
  FROM youtube_channels yc
  WHERE 
    yc.active_status = true 
    AND yc.smart_schedule_enabled = true
    AND (yc.next_smart_check IS NULL OR yc.next_smart_check <= NOW())
    AND yc.monitoring_priority <= p_max_priority
    AND yc.consecutive_empty_checks < 10 -- Don't check channels that consistently have no content
  ORDER BY 
    yc.monitoring_priority DESC, -- Highest priority first
    yc.activity_score DESC, -- Most active channels first
    yc.next_smart_check ASC -- Earliest due check first
  LIMIT p_max_channels;
END;
$$ LANGUAGE plpgsql;

-- Function to update channel statistics after monitoring
CREATE OR REPLACE FUNCTION update_channel_statistics(
  p_channel_id UUID,
  p_videos_found INTEGER,
  p_new_videos INTEGER,
  p_last_video_date TIMESTAMP WITH TIME ZONE DEFAULT NULL
) RETURNS VOID AS $$
DECLARE
  v_current_avg DECIMAL(5,2);
  v_new_avg DECIMAL(5,2);
  v_weeks_since_last_video INTEGER;
BEGIN
  -- Update last video date if new videos were found
  IF p_new_videos > 0 AND p_last_video_date IS NOT NULL THEN
    UPDATE youtube_channels 
    SET last_video_date = p_last_video_date
    WHERE id = p_channel_id;
  END IF;
  
  -- Calculate average videos per week based on recent activity
  SELECT average_videos_per_week INTO v_current_avg
  FROM youtube_channels 
  WHERE id = p_channel_id;
  
  -- Simple moving average calculation (can be enhanced with more sophisticated algorithms)
  v_new_avg := (v_current_avg * 0.7) + (p_new_videos * 0.3);
  
  -- Update average videos per week
  UPDATE youtube_channels 
  SET average_videos_per_week = v_new_avg
  WHERE id = p_channel_id;
  
  -- Update monitoring priority
  UPDATE youtube_channels 
  SET monitoring_priority = calculate_channel_priority(p_channel_id)
  WHERE id = p_channel_id;
END;
$$ LANGUAGE plpgsql;

-- Function to get smart monitoring dashboard data
CREATE OR REPLACE FUNCTION get_smart_monitoring_dashboard() RETURNS TABLE(
  total_channels INTEGER,
  active_channels INTEGER,
  high_priority_channels INTEGER,
  medium_priority_channels INTEGER,
  low_priority_channels INTEGER,
  channels_due_for_check INTEGER,
  average_activity_score DECIMAL(3,2),
  total_api_calls_today INTEGER,
  new_videos_today INTEGER
) AS $$
DECLARE
  v_high_threshold INTEGER := 80;
  v_medium_threshold INTEGER := 50;
  v_low_threshold INTEGER := 20;
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(*)::INTEGER as total_channels,
    COUNT(*) FILTER (WHERE active_status = true)::INTEGER as active_channels,
    COUNT(*) FILTER (WHERE active_status = true AND monitoring_priority >= v_high_threshold)::INTEGER as high_priority_channels,
    COUNT(*) FILTER (WHERE active_status = true AND monitoring_priority >= v_medium_threshold AND monitoring_priority < v_high_threshold)::INTEGER as medium_priority_channels,
    COUNT(*) FILTER (WHERE active_status = true AND monitoring_priority >= v_low_threshold AND monitoring_priority < v_medium_threshold)::INTEGER as low_priority_channels,
    COUNT(*) FILTER (WHERE active_status = true AND smart_schedule_enabled = true AND (next_smart_check IS NULL OR next_smart_check <= NOW()))::INTEGER as channels_due_for_check,
    AVG(activity_score)::DECIMAL(3,2) as average_activity_score,
    COALESCE((
      SELECT SUM(api_calls_used) 
      FROM channel_activity_log 
      WHERE check_date >= CURRENT_DATE
    ), 0)::INTEGER as total_api_calls_today,
    COALESCE((
      SELECT SUM(new_videos) 
      FROM channel_activity_log 
      WHERE check_date >= CURRENT_DATE
    ), 0)::INTEGER as new_videos_today
  FROM youtube_channels;
END;
$$ LANGUAGE plpgsql;

-- Function to get channel performance analytics
CREATE OR REPLACE FUNCTION get_channel_performance_analytics(
  p_days_back INTEGER DEFAULT 30
) RETURNS TABLE(
  channel_id UUID,
  channel_name TEXT,
  total_checks INTEGER,
  total_videos_found INTEGER,
  total_new_videos INTEGER,
  average_priority DECIMAL(5,2),
  activity_score DECIMAL(3,2),
  efficiency_ratio DECIMAL(5,2)
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    yc.id as channel_id,
    yc.channel_name,
    COUNT(cal.id)::INTEGER as total_checks,
    COALESCE(SUM(cal.videos_found), 0)::INTEGER as total_videos_found,
    COALESCE(SUM(cal.new_videos), 0)::INTEGER as total_new_videos,
    AVG(yc.monitoring_priority)::DECIMAL(5,2) as average_priority,
    yc.activity_score,
    CASE 
      WHEN COUNT(cal.id) > 0 THEN 
        (COALESCE(SUM(cal.new_videos), 0)::DECIMAL / COUNT(cal.id)::DECIMAL)
      ELSE 0 
    END::DECIMAL(5,2) as efficiency_ratio
  FROM youtube_channels yc
  LEFT JOIN channel_activity_log cal ON yc.id = cal.channel_id 
    AND cal.check_date >= CURRENT_DATE - INTERVAL '1 day' * p_days_back
  WHERE yc.active_status = true
  GROUP BY yc.id, yc.channel_name, yc.activity_score
  ORDER BY efficiency_ratio DESC, yc.activity_score DESC;
END;
$$ LANGUAGE plpgsql; 