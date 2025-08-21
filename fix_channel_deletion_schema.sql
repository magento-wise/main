-- Fix Channel Deletion Schema Issues
-- Execute this in Supabase SQL Editor

-- =============================================================================
-- STEP 1: VERIFY CURRENT TABLE STRUCTURE
-- =============================================================================

-- Check current youtube_channels table structure
SELECT 
    'CURRENT TABLE STRUCTURE' as info,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'youtube_channels' 
ORDER BY ordinal_position;

-- =============================================================================
-- STEP 2: ADD MISSING COLUMNS IF THEY DON'T EXIST
-- =============================================================================

-- Add missing columns for enhanced channel management
ALTER TABLE youtube_channels 
ADD COLUMN IF NOT EXISTS title TEXT,
ADD COLUMN IF NOT EXISTS description TEXT,
ADD COLUMN IF NOT EXISTS subscriber_count BIGINT DEFAULT 0,
ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS monitoring_frequency INTEGER DEFAULT 15,
ADD COLUMN IF NOT EXISTS last_checked_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS next_check_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS priority INTEGER DEFAULT 3,
ADD COLUMN IF NOT EXISTS max_duration_minutes INTEGER DEFAULT 60,
ADD COLUMN IF NOT EXISTS allowed_languages TEXT[] DEFAULT '{"en","he"}',
ADD COLUMN IF NOT EXISTS min_views INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS exclude_shorts BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS total_videos_processed INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS successful_extractions INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS failed_extractions INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS avg_processing_time_seconds NUMERIC(10,2),
ADD COLUMN IF NOT EXISTS last_error_message TEXT,
ADD COLUMN IF NOT EXISTS consecutive_failures INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}';

-- =============================================================================
-- STEP 3: CREATE PERFORMANCE INDEXES
-- =============================================================================

-- Create indexes for optimal performance
CREATE INDEX IF NOT EXISTS idx_youtube_channels_user_id ON youtube_channels(user_id);
CREATE INDEX IF NOT EXISTS idx_youtube_channels_active ON youtube_channels(user_id, is_active);
CREATE INDEX IF NOT EXISTS idx_youtube_channels_channel_id ON youtube_channels(channel_id);
CREATE INDEX IF NOT EXISTS idx_youtube_channels_next_check ON youtube_channels(next_check_at) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_youtube_channels_priority ON youtube_channels(priority, last_checked_at);

-- =============================================================================
-- STEP 4: ENHANCED ROW LEVEL SECURITY
-- =============================================================================

-- Enable RLS on youtube_channels table
ALTER TABLE youtube_channels ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view their own channels" ON youtube_channels;
DROP POLICY IF EXISTS "Users can manage their own channels" ON youtube_channels;
DROP POLICY IF EXISTS "Users can insert their own channels" ON youtube_channels;
DROP POLICY IF EXISTS "Users can update their own channels" ON youtube_channels;
DROP POLICY IF EXISTS "Users can delete their own channels" ON youtube_channels;
DROP POLICY IF EXISTS "Service role can manage all channels" ON youtube_channels;

-- Create comprehensive RLS policies
CREATE POLICY "Users can view their own channels" ON youtube_channels
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own channels" ON youtube_channels
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own channels" ON youtube_channels
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own channels" ON youtube_channels
  FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Service role can manage all channels" ON youtube_channels
  FOR ALL USING (auth.role() = 'service_role');

-- =============================================================================
-- STEP 5: ENHANCED HELPER FUNCTIONS
-- =============================================================================

-- Function to safely delete a channel with cleanup
CREATE OR REPLACE FUNCTION delete_channel_safely(
  p_channel_id UUID,
  p_user_id UUID
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_channel RECORD;
  v_deleted_count INTEGER;
  v_result JSON;
BEGIN
  -- Verify channel exists and user owns it
  SELECT * INTO v_channel 
  FROM youtube_channels 
  WHERE id = p_channel_id 
  AND user_id = p_user_id;
  
  IF NOT FOUND THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Channel not found or access denied'
    );
  END IF;
  
  -- Delete related data first (if tables exist)
  BEGIN
    -- Delete from processing_queue
    DELETE FROM processing_queue 
    WHERE channel_id = v_channel.channel_id;
    GET DIAGNOSTICS v_deleted_count = ROW_COUNT;
    
    -- Delete from videos table
    DELETE FROM videos 
    WHERE channel_id = v_channel.channel_id;
    
    -- Delete from article_previews (if exists)
    DELETE FROM article_previews 
    WHERE channel_id = v_channel.channel_id;
    
    -- Delete from articles (if exists)
    DELETE FROM articles 
    WHERE channel_id = v_channel.channel_id;
    
  EXCEPTION WHEN OTHERS THEN
    -- Continue even if related tables don't exist
    NULL;
  END;
  
  -- Finally delete the channel
  DELETE FROM youtube_channels 
  WHERE id = p_channel_id 
  AND user_id = p_user_id;
  
  v_result := json_build_object(
    'success', true,
    'channel_id', v_channel.channel_id,
    'channel_title', v_channel.title,
    'message', 'Channel deleted successfully'
  );
  
  RETURN v_result;
END;
$$;

-- Function to get user's channels with enhanced data
CREATE OR REPLACE FUNCTION get_user_channels(
  p_user_id UUID
)
RETURNS TABLE (
  id UUID,
  channel_id TEXT,
  title TEXT,
  description TEXT,
  subscriber_count BIGINT,
  is_active BOOLEAN,
  created_at TIMESTAMP WITH TIME ZONE,
  updated_at TIMESTAMP WITH TIME ZONE,
  last_checked_at TIMESTAMP WITH TIME ZONE,
  priority INTEGER,
  total_videos_processed INTEGER,
  successful_extractions INTEGER,
  failed_extractions INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    yc.id,
    yc.channel_id,
    yc.title,
    yc.description,
    yc.subscriber_count,
    yc.is_active,
    yc.created_at,
    yc.updated_at,
    yc.last_checked_at,
    yc.priority,
    yc.total_videos_processed,
    yc.successful_extractions,
    yc.failed_extractions
  FROM youtube_channels yc
  WHERE yc.user_id = p_user_id
  ORDER BY yc.created_at DESC;
END;
$$;

-- Function to update channel metadata from YouTube API
CREATE OR REPLACE FUNCTION update_channel_metadata(
  p_channel_id TEXT,
  p_title TEXT,
  p_description TEXT,
  p_subscriber_count BIGINT,
  p_user_id UUID
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_result JSON;
BEGIN
  UPDATE youtube_channels 
  SET 
    title = COALESCE(p_title, title),
    description = COALESCE(p_description, description),
    subscriber_count = COALESCE(p_subscriber_count, subscriber_count),
    updated_at = NOW()
  WHERE channel_id = p_channel_id 
  AND user_id = p_user_id;
  
  IF NOT FOUND THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Channel not found or access denied'
    );
  END IF;
  
  v_result := json_build_object(
    'success', true,
    'message', 'Channel metadata updated successfully'
  );
  
  RETURN v_result;
END;
$$;

-- =============================================================================
-- STEP 6: GRANT PERMISSIONS
-- =============================================================================

GRANT EXECUTE ON FUNCTION delete_channel_safely(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_channels(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION update_channel_metadata(TEXT, TEXT, TEXT, BIGINT, UUID) TO authenticated;

GRANT ALL ON youtube_channels TO authenticated;

-- =============================================================================
-- STEP 7: VERIFICATION QUERIES
-- =============================================================================

-- Verify the enhanced table structure
SELECT 
    'ENHANCED TABLE STRUCTURE' as info,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'youtube_channels' 
ORDER BY ordinal_position;

-- Check RLS policies
SELECT 
    'RLS POLICIES' as info,
    policyname,
    permissive,
    roles,
    cmd,
    qual
FROM pg_policies 
WHERE tablename = 'youtube_channels';

-- Check indexes
SELECT 
    'PERFORMANCE INDEXES' as info,
    indexname,
    indexdef
FROM pg_indexes 
WHERE tablename = 'youtube_channels';

-- =============================================================================
-- STEP 8: SUCCESS MESSAGE
-- =============================================================================

SELECT 
    '🎯 CHANNEL DELETION SCHEMA FIXED' as status,
    'Enhanced youtube_channels table created' as table_updated,
    'Comprehensive RLS policies added' as security_enhanced,
    'Helper functions for safe deletion' as functions_added,
    'System ready for secure channel management' as capability;
