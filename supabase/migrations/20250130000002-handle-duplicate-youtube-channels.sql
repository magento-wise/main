-- Handle duplicate YouTube channels across users
-- This migration ensures proper handling when multiple users monitor the same channel

-- First, let's add a unique constraint on (user_id, channel_id) to prevent duplicates per user
-- But allow the same channel_id across different users
ALTER TABLE public.youtube_channels 
ADD CONSTRAINT youtube_channels_user_channel_unique 
UNIQUE (user_id, channel_id);

-- Add an index for efficient lookups
CREATE INDEX IF NOT EXISTS idx_youtube_channels_user_channel 
ON public.youtube_channels(user_id, channel_id);

-- Create a function to check if a channel is already monitored by a user
CREATE OR REPLACE FUNCTION is_channel_monitored_by_user(
  p_user_id UUID,
  p_channel_id TEXT
)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.youtube_channels 
    WHERE user_id = p_user_id AND channel_id = p_channel_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a function to get channel monitoring statistics
CREATE OR REPLACE FUNCTION get_channel_monitoring_stats(
  p_channel_id TEXT
)
RETURNS TABLE (
  channel_id TEXT,
  total_monitors INTEGER,
  user_count INTEGER,
  is_monitored_by_current_user BOOLEAN
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    yc.channel_id,
    COUNT(*)::INTEGER as total_monitors,
    COUNT(DISTINCT yc.user_id)::INTEGER as user_count,
    EXISTS(
      SELECT 1 FROM public.youtube_channels 
      WHERE channel_id = p_channel_id AND user_id = auth.uid()
    ) as is_monitored_by_current_user
  FROM public.youtube_channels yc
  WHERE yc.channel_id = p_channel_id
  GROUP BY yc.channel_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a function to add a channel with duplicate checking
CREATE OR REPLACE FUNCTION add_youtube_channel_safe(
  p_channel_id TEXT,
  p_channel_name TEXT,
  p_channel_url TEXT DEFAULT NULL,
  p_avatar_url TEXT DEFAULT NULL,
  p_subscriber_count INTEGER DEFAULT 0,
  p_video_count INTEGER DEFAULT 0,
  p_view_count INTEGER DEFAULT 0,
  p_min_views_threshold INTEGER DEFAULT 1000,
  p_processing_priority INTEGER DEFAULT 3
)
RETURNS TABLE (
  success BOOLEAN,
  message TEXT,
  channel_id UUID
) AS $$
DECLARE
  v_user_id UUID;
  v_existing_channel_id UUID;
BEGIN
  -- Get current user
  v_user_id := auth.uid();
  
  IF v_user_id IS NULL THEN
    RETURN QUERY SELECT FALSE, 'User not authenticated'::TEXT, NULL::UUID;
    RETURN;
  END IF;
  
  -- Check if user already monitors this channel
  SELECT id INTO v_existing_channel_id
  FROM public.youtube_channels 
  WHERE user_id = v_user_id AND channel_id = p_channel_id;
  
  IF v_existing_channel_id IS NOT NULL THEN
    RETURN QUERY SELECT FALSE, 'Channel already monitored by this user'::TEXT, v_existing_channel_id;
    RETURN;
  END IF;
  
  -- Insert new channel
  INSERT INTO public.youtube_channels (
    user_id,
    channel_id,
    channel_name,
    channel_url,
    avatar_url,
    subscriber_count,
    video_count,
    view_count,
    min_views_threshold,
    processing_priority,
    active_status,
    monitoring_enabled
  ) VALUES (
    v_user_id,
    p_channel_id,
    p_channel_name,
    p_channel_url,
    p_avatar_url,
    p_subscriber_count,
    p_video_count,
    p_view_count,
    p_min_views_threshold,
    p_processing_priority,
    TRUE,
    TRUE
  ) RETURNING id INTO v_existing_channel_id;
  
  RETURN QUERY SELECT TRUE, 'Channel added successfully'::TEXT, v_existing_channel_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a function to get channels monitored by multiple users
CREATE OR REPLACE FUNCTION get_popular_channels()
RETURNS TABLE (
  channel_id TEXT,
  channel_name TEXT,
  channel_url TEXT,
  avatar_url TEXT,
  subscriber_count INTEGER,
  total_monitors INTEGER,
  is_monitored_by_current_user BOOLEAN
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    yc.channel_id,
    yc.channel_name,
    yc.channel_url,
    yc.avatar_url,
    yc.subscriber_count,
    COUNT(*)::INTEGER as total_monitors,
    EXISTS(
      SELECT 1 FROM public.youtube_channels yc2
      WHERE yc2.channel_id = yc.channel_id AND yc2.user_id = auth.uid()
    ) as is_monitored_by_current_user
  FROM public.youtube_channels yc
  GROUP BY yc.channel_id, yc.channel_name, yc.channel_url, yc.avatar_url, yc.subscriber_count
  HAVING COUNT(*) > 1
  ORDER BY COUNT(*) DESC, yc.subscriber_count DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant permissions to authenticated users
GRANT EXECUTE ON FUNCTION is_channel_monitored_by_user(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION get_channel_monitoring_stats(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION add_youtube_channel_safe(TEXT, TEXT, TEXT, TEXT, INTEGER, INTEGER, INTEGER, INTEGER, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION get_popular_channels() TO authenticated;

-- Create a view for channel monitoring analytics (admin only)
CREATE OR REPLACE VIEW channel_monitoring_analytics AS
SELECT 
  channel_id,
  channel_name,
  COUNT(*) as total_monitors,
  COUNT(DISTINCT user_id) as unique_users,
  AVG(subscriber_count) as avg_subscriber_count,
  MAX(created_at) as last_added,
  MIN(created_at) as first_added
FROM public.youtube_channels
GROUP BY channel_id, channel_name
ORDER BY COUNT(*) DESC;

-- Grant view access to service role only (admin function)
GRANT SELECT ON channel_monitoring_analytics TO service_role; 