-- Enhanced Transcript Extraction System
-- Execute this in Supabase SQL Editor

-- =============================================================================
-- STEP 1: ENHANCED YOUTUBE_CHANNELS TABLE
-- =============================================================================

-- Drop existing table if it exists and recreate with enhanced structure
DROP TABLE IF EXISTS youtube_channels CASCADE;

CREATE TABLE youtube_channels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_id TEXT UNIQUE NOT NULL,
  user_id UUID REFERENCES auth.users(id) NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  subscriber_count BIGINT,
  video_count INTEGER,
  
  -- Monitoring Configuration
  is_active BOOLEAN DEFAULT true,
  monitoring_frequency INTEGER DEFAULT 15, -- minutes
  last_checked_at TIMESTAMP WITH TIME ZONE,
  last_video_published_at TIMESTAMP WITH TIME ZONE,
  next_check_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  priority INTEGER DEFAULT 3, -- 1=high, 5=low
  
  -- Filtering Settings
  max_duration_minutes INTEGER DEFAULT 60,
  allowed_languages TEXT[] DEFAULT '{"en","he"}',
  min_views INTEGER DEFAULT 0,
  exclude_shorts BOOLEAN DEFAULT false,
  
  -- Performance Tracking
  total_videos_processed INTEGER DEFAULT 0,
  successful_extractions INTEGER DEFAULT 0,
  failed_extractions INTEGER DEFAULT 0,
  avg_processing_time_seconds NUMERIC(10,2),
  
  -- Error Handling
  last_error_message TEXT,
  consecutive_failures INTEGER DEFAULT 0,
  
  -- Metadata
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================================================
-- STEP 2: ENHANCED VIDEOS TABLE (REPLACES YOUTUBE_TRANSCRIPTS)
-- =============================================================================

-- Drop existing videos table if it exists
DROP TABLE IF EXISTS videos CASCADE;

CREATE TABLE videos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id TEXT UNIQUE NOT NULL,
  channel_id TEXT NOT NULL,
  
  -- Video Metadata
  title TEXT NOT NULL,
  description TEXT,
  duration_seconds INTEGER,
  published_at TIMESTAMP WITH TIME ZONE,
  view_count BIGINT DEFAULT 0,
  like_count INTEGER DEFAULT 0,
  comment_count INTEGER DEFAULT 0,
  thumbnail_url TEXT,
  tags TEXT[],
  category_id TEXT,
  
  -- Transcript Data
  transcript TEXT,
  transcript_language TEXT,
  transcript_source TEXT, -- 'auto', 'manual', 'user_generated'
  transcript_confidence NUMERIC(3,2), -- 0.00 to 1.00
  
  -- Processing Status
  status TEXT DEFAULT 'pending' CHECK (status IN (
    'pending', 'processing', 'completed', 
    'failed', 'no_transcript', 'language_unsupported',
    'duration_exceeded', 'private_video', 'deleted',
    'permanently_failed'
  )),
  
  -- Error Handling
  retry_count INTEGER DEFAULT 0,
  max_retries INTEGER DEFAULT 3,
  last_error_message TEXT,
  last_processed_at TIMESTAMP WITH TIME ZONE,
  
  -- Performance Metrics
  extraction_time_seconds NUMERIC(8,2),
  api_calls_used INTEGER DEFAULT 0,
  
  -- Rich Metadata
  metadata JSONB DEFAULT '{}', -- Store additional YouTube API data
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================================================
-- STEP 3: PROCESSING QUEUE TABLE
-- =============================================================================

CREATE TABLE processing_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id TEXT NOT NULL,
  channel_id TEXT NOT NULL,
  priority INTEGER DEFAULT 3, -- 1=high, 5=low
  processing_type TEXT DEFAULT 'transcript_extraction',
  
  -- Queue Management
  status TEXT DEFAULT 'queued' CHECK (status IN (
    'queued', 'processing', 'completed', 'failed', 'cancelled'
  )),
  scheduled_for TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  
  -- Error Handling
  retry_count INTEGER DEFAULT 0,
  max_retries INTEGER DEFAULT 3,
  error_message TEXT,
  
  -- Metadata
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================================================
-- STEP 4: SYSTEM ANALYTICS TABLE
-- =============================================================================

CREATE TABLE system_analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  metric_name TEXT NOT NULL,
  metric_value NUMERIC,
  metric_data JSONB DEFAULT '{}',
  period_start TIMESTAMP WITH TIME ZONE,
  period_end TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================================================
-- STEP 5: PERFORMANCE INDEXES
-- =============================================================================

-- Videos table indexes
CREATE INDEX idx_videos_channel_id ON videos(channel_id);
CREATE INDEX idx_videos_status ON videos(status);
CREATE INDEX idx_videos_published_at ON videos(published_at);
CREATE INDEX idx_videos_retry_count ON videos(retry_count) WHERE status = 'failed';
CREATE INDEX idx_videos_transcript_search ON videos USING gin(to_tsvector('english', transcript));

-- Processing queue indexes
CREATE INDEX idx_processing_queue_status ON processing_queue(status);
CREATE INDEX idx_processing_queue_scheduled ON processing_queue(scheduled_for) WHERE status = 'queued';
CREATE INDEX idx_processing_queue_priority ON processing_queue(priority, scheduled_for) WHERE status = 'queued';

-- YouTube channels indexes
CREATE INDEX idx_youtube_channels_active ON youtube_channels(is_active, next_check_at);
CREATE INDEX idx_youtube_channels_priority ON youtube_channels(priority, last_checked_at);

-- =============================================================================
-- STEP 6: ENHANCED HELPER FUNCTIONS
-- =============================================================================

-- Function to check if video qualifies for processing
CREATE OR REPLACE FUNCTION check_video_qualification_enhanced(
  p_video_id TEXT,
  p_duration_seconds INTEGER,
  p_language TEXT DEFAULT 'en',
  p_published_at TIMESTAMP WITH TIME ZONE,
  p_view_count BIGINT DEFAULT 0,
  p_channel_id TEXT
)
RETURNS JSON
LANGUAGE plpgsql
AS $$
DECLARE
  v_channel RECORD;
  v_already_exists BOOLEAN;
  v_qualifies BOOLEAN := true;
  v_reason TEXT;
  v_result JSON;
BEGIN
  -- Get channel settings
  SELECT * INTO v_channel FROM youtube_channels WHERE channel_id = p_channel_id;
  
  IF NOT FOUND THEN
    v_qualifies := false;
    v_reason := 'Channel not found';
  ELSE
    -- Check if video already exists
    SELECT EXISTS(SELECT 1 FROM videos WHERE video_id = p_video_id) INTO v_already_exists;
    
    IF v_already_exists THEN
      v_qualifies := false;
      v_reason := 'Video already processed';
    END IF;
    
    -- Check duration limit
    IF p_duration_seconds > (v_channel.max_duration_minutes * 60) THEN
      v_qualifies := false;
      v_reason := 'Video exceeds duration limit of ' || v_channel.max_duration_minutes || ' minutes';
    END IF;
    
    -- Check language
    IF p_language NOT IN (SELECT unnest(v_channel.allowed_languages)) THEN
      v_qualifies := false;
      v_reason := 'Language ' || p_language || ' not in allowed languages: ' || array_to_string(v_channel.allowed_languages, ', ');
    END IF;
    
    -- Check minimum views
    IF p_view_count < v_channel.min_views THEN
      v_qualifies := false;
      v_reason := 'Video has insufficient views (' || p_view_count || ' < ' || v_channel.min_views || ')';
    END IF;
    
    -- Check if shorts are excluded
    IF v_channel.exclude_shorts AND p_duration_seconds <= 60 THEN
      v_qualifies := false;
      v_reason := 'YouTube Shorts are excluded from processing';
    END IF;
  END IF;
  
  v_result := json_build_object(
    'qualifies', v_qualifies,
    'reason', v_reason,
    'already_exists', v_already_exists,
    'duration_seconds', p_duration_seconds,
    'language', p_language,
    'published_at', p_published_at,
    'view_count', p_view_count
  );
  
  RETURN v_result;
END;
$$;

-- Function to queue video for processing
CREATE OR REPLACE FUNCTION queue_video_for_processing(
  p_video_id TEXT,
  p_channel_id TEXT,
  p_title TEXT,
  p_description TEXT,
  p_duration_seconds INTEGER,
  p_published_at TIMESTAMP WITH TIME ZONE,
  p_view_count BIGINT,
  p_priority INTEGER DEFAULT 3
)
RETURNS JSON
LANGUAGE plpgsql
AS $$
DECLARE
  v_queue_id UUID;
  v_video_id UUID;
  v_result JSON;
BEGIN
  -- Insert into videos table
  INSERT INTO videos (
    video_id, channel_id, title, description, 
    duration_seconds, published_at, view_count
  ) VALUES (
    p_video_id, p_channel_id, p_title, p_description,
    p_duration_seconds, p_published_at, p_view_count
  ) ON CONFLICT (video_id) DO NOTHING
  RETURNING id INTO v_video_id;
  
  -- Insert into processing queue
  INSERT INTO processing_queue (
    video_id, channel_id, priority, processing_type
  ) VALUES (
    p_video_id, p_channel_id, p_priority, 'transcript_extraction'
  ) ON CONFLICT DO NOTHING
  RETURNING id INTO v_queue_id;
  
  v_result := json_build_object(
    'success', true,
    'video_id', p_video_id,
    'queue_id', v_queue_id,
    'status', 'queued'
  );
  
  RETURN v_result;
END;
$$;

-- Function to get next videos for processing
CREATE OR REPLACE FUNCTION get_next_videos_for_processing(
  p_limit INTEGER DEFAULT 10
)
RETURNS TABLE (
  queue_id UUID,
  video_id TEXT,
  channel_id TEXT,
  priority INTEGER,
  processing_type TEXT
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    pq.id as queue_id,
    pq.video_id,
    pq.channel_id,
    pq.priority,
    pq.processing_type
  FROM processing_queue pq
  WHERE pq.status = 'queued'
    AND pq.scheduled_for <= NOW()
  ORDER BY pq.priority ASC, pq.scheduled_for ASC
  LIMIT p_limit;
END;
$$;

-- Function to update processing status
CREATE OR REPLACE FUNCTION update_processing_status(
  p_queue_id UUID,
  p_status TEXT,
  p_error_message TEXT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
AS $$
DECLARE
  v_result JSON;
BEGIN
  UPDATE processing_queue 
  SET 
    status = p_status,
    error_message = p_error_message,
    started_at = CASE WHEN p_status = 'processing' THEN NOW() ELSE started_at END,
    completed_at = CASE WHEN p_status IN ('completed', 'failed') THEN NOW() ELSE completed_at END,
    retry_count = CASE WHEN p_status = 'failed' THEN retry_count + 1 ELSE retry_count END
  WHERE id = p_queue_id;
  
  v_result := json_build_object(
    'success', true,
    'queue_id', p_queue_id,
    'status', p_status
  );
  
  RETURN v_result;
END;
$$;

-- Function to handle failed extractions with exponential backoff
CREATE OR REPLACE FUNCTION handle_failed_extractions()
RETURNS JSON
LANGUAGE plpgsql
AS $$
DECLARE
  v_retried_count INTEGER;
  v_permanently_failed_count INTEGER;
BEGIN
  -- Retry failed videos with exponential backoff
  UPDATE videos 
  SET 
    status = 'pending',
    retry_count = retry_count + 1,
    last_processed_at = NOW() + (INTERVAL '1 hour' * POWER(2, retry_count))
  WHERE status = 'failed' 
    AND retry_count < max_retries
    AND last_processed_at < NOW() - INTERVAL '1 hour';
  
  GET DIAGNOSTICS v_retried_count = ROW_COUNT;
  
  -- Mark permanently failed videos
  UPDATE videos 
  SET status = 'permanently_failed'
  WHERE status = 'failed' 
    AND retry_count >= max_retries;
  
  GET DIAGNOSTICS v_permanently_failed_count = ROW_COUNT;
  
  RETURN json_build_object(
    'success', true,
    'retried_count', v_retried_count,
    'permanently_failed_count', v_permanently_failed_count
  );
END;
$$;

-- Function to update system analytics
CREATE OR REPLACE FUNCTION update_system_analytics(
  p_metric_name TEXT,
  p_metric_value NUMERIC,
  p_metric_data JSONB DEFAULT '{}'
)
RETURNS JSON
LANGUAGE plpgsql
AS $$
DECLARE
  v_analytics_id UUID;
BEGIN
  INSERT INTO system_analytics (
    metric_name, metric_value, metric_data, 
    period_start, period_end
  ) VALUES (
    p_metric_name, p_metric_value, p_metric_data,
    NOW() - INTERVAL '1 hour', NOW()
  ) RETURNING id INTO v_analytics_id;
  
  RETURN json_build_object(
    'success', true,
    'analytics_id', v_analytics_id
  );
END;
$$;

-- =============================================================================
-- STEP 7: SYSTEM HEALTH VIEW
-- =============================================================================

CREATE VIEW system_health AS
SELECT 
  'processing_queue' as component,
  COUNT(*) FILTER (WHERE status = 'queued') as queued,
  COUNT(*) FILTER (WHERE status = 'processing') as processing,
  COUNT(*) FILTER (WHERE status = 'failed') as failed,
  AVG(EXTRACT(EPOCH FROM (completed_at - started_at))) as avg_processing_time
FROM processing_queue
WHERE created_at > NOW() - INTERVAL '24 hours'

UNION ALL

SELECT 
  'transcript_extraction' as component,
  COUNT(*) FILTER (WHERE status = 'pending') as queued,
  COUNT(*) FILTER (WHERE status = 'processing') as processing,
  COUNT(*) FILTER (WHERE status = 'failed') as failed,
  AVG(extraction_time_seconds) as avg_processing_time
FROM videos
WHERE created_at > NOW() - INTERVAL '24 hours'

UNION ALL

SELECT 
  'channel_monitoring' as component,
  COUNT(*) FILTER (WHERE is_active = true) as active_channels,
  COUNT(*) FILTER (WHERE last_error_message IS NOT NULL) as channels_with_errors,
  COUNT(*) FILTER (WHERE next_check_at <= NOW()) as channels_due_for_check,
  AVG(avg_processing_time_seconds) as avg_processing_time
FROM youtube_channels;

-- =============================================================================
-- STEP 8: RLS POLICIES
-- =============================================================================

-- Enable RLS on all tables
ALTER TABLE youtube_channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE processing_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_analytics ENABLE ROW LEVEL SECURITY;

-- YouTube channels policies
CREATE POLICY "Users can view their own channels" ON youtube_channels
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can manage their own channels" ON youtube_channels
  FOR ALL USING (user_id = auth.uid());

CREATE POLICY "Service role can manage all channels" ON youtube_channels
  FOR ALL USING (auth.role() = 'service_role');

-- Videos policies
CREATE POLICY "Users can view their own videos" ON videos
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM youtube_channels yc 
      WHERE yc.channel_id = videos.channel_id 
      AND yc.user_id = auth.uid()
    )
  );

CREATE POLICY "Service role can manage all videos" ON videos
  FOR ALL USING (auth.role() = 'service_role');

-- Processing queue policies
CREATE POLICY "Service role can manage processing queue" ON processing_queue
  FOR ALL USING (auth.role() = 'service_role');

-- System analytics policies
CREATE POLICY "Service role can manage analytics" ON system_analytics
  FOR ALL USING (auth.role() = 'service_role');

-- =============================================================================
-- STEP 9: GRANT PERMISSIONS
-- =============================================================================

GRANT EXECUTE ON FUNCTION check_video_qualification_enhanced(TEXT, INTEGER, TEXT, TIMESTAMP WITH TIME ZONE, BIGINT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION queue_video_for_processing(TEXT, TEXT, TEXT, TEXT, INTEGER, TIMESTAMP WITH TIME ZONE, BIGINT, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION get_next_videos_for_processing(INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION update_processing_status(UUID, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION handle_failed_extractions() TO authenticated;
GRANT EXECUTE ON FUNCTION update_system_analytics(TEXT, NUMERIC, JSONB) TO authenticated;

GRANT ALL ON TABLE youtube_channels TO authenticated;
GRANT ALL ON TABLE videos TO authenticated;
GRANT ALL ON TABLE processing_queue TO authenticated;
GRANT ALL ON TABLE system_analytics TO authenticated;

-- =============================================================================
-- STEP 10: SUCCESS MESSAGE
-- =============================================================================

SELECT 
    '🎯 ENHANCED TRANSCRIPT SYSTEM CREATED' as status,
    'Unified videos table with advanced features' as table_created,
    'Processing queue for smart batching' as queue_system,
    'System analytics for monitoring' as analytics,
    'System ready for enterprise-grade transcript extraction' as capability;
