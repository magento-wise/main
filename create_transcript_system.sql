-- AuthorityRank Transcript Extraction System
-- Execute this in Supabase SQL Editor

-- =============================================================================
-- STEP 1: CREATE YOUTUBE_TRANSCRIPTS TABLE
-- =============================================================================

CREATE TABLE IF NOT EXISTS youtube_transcripts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id TEXT UNIQUE NOT NULL,
  channel_id TEXT NOT NULL,
  title TEXT,
  transcript_text TEXT,
  language TEXT DEFAULT 'en',
  published_at TIMESTAMP WITH TIME ZONE,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'complete', 'failed', 'no_transcript')),
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================================================
-- STEP 2: CREATE SYSTEM SETTINGS TABLE
-- =============================================================================

CREATE TABLE IF NOT EXISTS transcript_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  max_duration_minutes INTEGER DEFAULT 60,
  allowed_languages TEXT[] DEFAULT ARRAY['en', 'he'],
  auto_extract BOOLEAN DEFAULT true,
  cron_interval_minutes INTEGER DEFAULT 15,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert default settings
INSERT INTO transcript_settings (max_duration_minutes, allowed_languages, auto_extract, cron_interval_minutes)
VALUES (60, ARRAY['en', 'he'], true, 15)
ON CONFLICT DO NOTHING;

-- =============================================================================
-- STEP 3: CREATE HELPER FUNCTIONS
-- =============================================================================

-- Function to check if video qualifies for transcript extraction
CREATE OR REPLACE FUNCTION check_video_qualification(
  p_video_id TEXT,
  p_duration_seconds INTEGER,
  p_language TEXT DEFAULT 'en',
  p_published_at TIMESTAMP WITH TIME ZONE
)
RETURNS JSON
LANGUAGE plpgsql
AS $$
DECLARE
  v_settings RECORD;
  v_already_exists BOOLEAN;
  v_qualifies BOOLEAN := true;
  v_reason TEXT;
  v_result JSON;
BEGIN
  -- Get system settings
  SELECT * INTO v_settings FROM transcript_settings LIMIT 1;
  
  -- Check if transcript already exists
  SELECT EXISTS(SELECT 1 FROM youtube_transcripts WHERE video_id = p_video_id) INTO v_already_exists;
  
  -- Check duration limit
  IF p_duration_seconds > (v_settings.max_duration_minutes * 60) THEN
    v_qualifies := false;
    v_reason := 'Video exceeds duration limit of ' || v_settings.max_duration_minutes || ' minutes';
  END IF;
  
  -- Check language
  IF p_language NOT IN (SELECT unnest(v_settings.allowed_languages)) THEN
    v_qualifies := false;
    v_reason := 'Language ' || p_language || ' not in allowed languages: ' || array_to_string(v_settings.allowed_languages, ', ');
  END IF;
  
  -- Check if already exists
  IF v_already_exists THEN
    v_qualifies := false;
    v_reason := 'Transcript already exists for this video';
  END IF;
  
  v_result := json_build_object(
    'qualifies', v_qualifies,
    'reason', v_reason,
    'already_exists', v_already_exists,
    'duration_seconds', p_duration_seconds,
    'language', p_language,
    'published_at', p_published_at
  );
  
  RETURN v_result;
END;
$$;

-- Function to get channels that need monitoring
CREATE OR REPLACE FUNCTION get_channels_for_monitoring()
RETURNS TABLE (
  id UUID,
  channel_id TEXT,
  channel_name TEXT,
  user_id UUID,
  active_status BOOLEAN,
  last_checked_at TIMESTAMP WITH TIME ZONE
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    yc.id,
    yc.channel_id,
    yc.channel_name,
    yc.user_id,
    yc.active_status,
    yc.last_checked_at
  FROM youtube_channels yc
  WHERE yc.active_status = true
  AND (yc.last_checked_at IS NULL OR yc.last_checked_at < NOW() - INTERVAL '15 minutes')
  ORDER BY yc.last_checked_at ASC NULLS FIRST;
END;
$$;

-- Function to update channel monitoring status
CREATE OR REPLACE FUNCTION update_channel_monitoring_status(
  p_channel_id TEXT,
  p_status TEXT DEFAULT 'checked',
  p_error_message TEXT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
AS $$
DECLARE
  v_result JSON;
BEGIN
  UPDATE youtube_channels 
  SET 
    last_checked_at = NOW(),
    monitoring_status = p_status,
    last_monitoring_error = p_error_message,
    updated_at = NOW()
  WHERE channel_id = p_channel_id;
  
  v_result := json_build_object(
    'success', true,
    'channel_id', p_channel_id,
    'status', p_status,
    'checked_at', NOW()
  );
  
  RETURN v_result;
END;
$$;

-- Function to insert transcript
CREATE OR REPLACE FUNCTION insert_transcript(
  p_video_id TEXT,
  p_channel_id TEXT,
  p_title TEXT,
  p_transcript_text TEXT,
  p_language TEXT DEFAULT 'en',
  p_published_at TIMESTAMP WITH TIME ZONE,
  p_status TEXT DEFAULT 'complete',
  p_metadata JSONB DEFAULT '{}'
)
RETURNS JSON
LANGUAGE plpgsql
AS $$
DECLARE
  v_transcript_id UUID;
  v_result JSON;
BEGIN
  INSERT INTO youtube_transcripts (
    video_id,
    channel_id,
    title,
    transcript_text,
    language,
    published_at,
    status,
    metadata
  ) VALUES (
    p_video_id,
    p_channel_id,
    p_title,
    p_transcript_text,
    p_language,
    p_published_at,
    p_status,
    p_metadata
  ) ON CONFLICT (video_id) DO UPDATE SET
    transcript_text = EXCLUDED.transcript_text,
    status = EXCLUDED.status,
    metadata = EXCLUDED.metadata,
    updated_at = NOW()
  RETURNING id INTO v_transcript_id;
  
  v_result := json_build_object(
    'success', true,
    'transcript_id', v_transcript_id,
    'video_id', p_video_id,
    'status', p_status
  );
  
  RETURN v_result;
END;
$$;

-- =============================================================================
-- STEP 4: CREATE RLS POLICIES
-- =============================================================================

-- Enable RLS on all tables
ALTER TABLE youtube_transcripts ENABLE ROW LEVEL SECURITY;
ALTER TABLE transcript_settings ENABLE ROW LEVEL SECURITY;

-- YouTube transcripts policies
CREATE POLICY "Users can view their own transcripts" ON youtube_transcripts
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM youtube_channels yc 
      WHERE yc.channel_id = youtube_transcripts.channel_id 
      AND yc.user_id = auth.uid()
    )
  );

CREATE POLICY "Service role can manage all transcripts" ON youtube_transcripts
  FOR ALL USING (auth.role() = 'service_role');

-- Transcript settings policies (read-only for authenticated users)
CREATE POLICY "Authenticated users can view transcript settings" ON transcript_settings
  FOR SELECT USING (auth.role() = 'authenticated');

-- =============================================================================
-- STEP 5: GRANT PERMISSIONS
-- =============================================================================

GRANT EXECUTE ON FUNCTION check_video_qualification(TEXT, INTEGER, TEXT, TIMESTAMP WITH TIME ZONE) TO authenticated;
GRANT EXECUTE ON FUNCTION get_channels_for_monitoring() TO authenticated;
GRANT EXECUTE ON FUNCTION update_channel_monitoring_status(TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION insert_transcript(TEXT, TEXT, TEXT, TEXT, TEXT, TIMESTAMP WITH TIME ZONE, TEXT, JSONB) TO authenticated;

GRANT ALL ON TABLE youtube_transcripts TO authenticated;
GRANT ALL ON TABLE transcript_settings TO authenticated;

-- =============================================================================
-- STEP 6: CREATE INDEXES FOR PERFORMANCE
-- =============================================================================

CREATE INDEX IF NOT EXISTS idx_youtube_transcripts_video_id ON youtube_transcripts(video_id);
CREATE INDEX IF NOT EXISTS idx_youtube_transcripts_channel_id ON youtube_transcripts(channel_id);
CREATE INDEX IF NOT EXISTS idx_youtube_transcripts_status ON youtube_transcripts(status);
CREATE INDEX IF NOT EXISTS idx_youtube_transcripts_published_at ON youtube_transcripts(published_at);

-- =============================================================================
-- STEP 7: SUCCESS MESSAGE
-- =============================================================================

SELECT 
    '🎯 TRANSCRIPT EXTRACTION SYSTEM CREATED' as status,
    'youtube_transcripts table created' as table_created,
    'Helper functions added' as functions_added,
    'System ready for transcript extraction' as capability;
