-- Comprehensive Channel Deletion Fix
-- Execute this in Supabase SQL Editor to fix all channel deletion issues

-- =============================================================================
-- STEP 1: VERIFY AND FIX YOUTUBE_CHANNELS TABLE STRUCTURE
-- =============================================================================

-- Check current youtube_channels table structure
SELECT 
    'CURRENT YOUTUBE_CHANNELS STRUCTURE' as info,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'youtube_channels' 
ORDER BY ordinal_position;

-- Add missing columns to youtube_channels table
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
-- STEP 2: CREATE PERFORMANCE INDEXES
-- =============================================================================

-- Create indexes for optimal performance
CREATE INDEX IF NOT EXISTS idx_youtube_channels_user_id ON youtube_channels(user_id);
CREATE INDEX IF NOT EXISTS idx_youtube_channels_active ON youtube_channels(user_id, is_active);
CREATE INDEX IF NOT EXISTS idx_youtube_channels_channel_id ON youtube_channels(channel_id);
CREATE INDEX IF NOT EXISTS idx_youtube_channels_next_check ON youtube_channels(next_check_at) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_youtube_channels_priority ON youtube_channels(priority, last_checked_at);

-- =============================================================================
-- STEP 3: ENHANCED ROW LEVEL SECURITY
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
-- STEP 4: CREATE ENHANCED SAFE DELETION FUNCTION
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

-- =============================================================================
-- STEP 5: CREATE REMOVED_CHANNELS TABLE
-- =============================================================================

-- Create removed_channels table to track deleted channels
CREATE TABLE IF NOT EXISTS removed_channels (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  channel_id TEXT NOT NULL,
  channel_name TEXT NOT NULL,
  channel_url TEXT,
  removed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  removed_by_user_id UUID REFERENCES auth.users(id),
  removal_reason TEXT DEFAULT 'user_removed',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_removed_channels_user_id ON removed_channels(user_id);
CREATE INDEX IF NOT EXISTS idx_removed_channels_channel_id ON removed_channels(channel_id);
CREATE INDEX IF NOT EXISTS idx_removed_channels_removed_at ON removed_channels(removed_at);

-- Add RLS policies for removed_channels table
ALTER TABLE removed_channels ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own removed channels" ON removed_channels;
CREATE POLICY "Users can view their own removed channels" ON removed_channels
  FOR SELECT USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can insert their own removed channels" ON removed_channels;
CREATE POLICY "Users can insert their own removed channels" ON removed_channels
  FOR INSERT WITH CHECK (user_id = auth.uid());

-- =============================================================================
-- STEP 6: CREATE COMPATIBILITY FUNCTIONS
-- =============================================================================

-- Function to check if channel is removed
CREATE OR REPLACE FUNCTION is_channel_removed(
  p_user_id UUID,
  p_channel_id TEXT
) RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM removed_channels 
    WHERE user_id = p_user_id 
    AND channel_id = p_channel_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to add channel to removed list
CREATE OR REPLACE FUNCTION add_removed_channel(
  p_user_id UUID,
  p_channel_id TEXT,
  p_channel_name TEXT,
  p_channel_url TEXT DEFAULT NULL,
  p_removal_reason TEXT DEFAULT 'user_removed'
) RETURNS UUID AS $$
DECLARE
  v_removed_id UUID;
BEGIN
  -- Insert into removed_channels table
  INSERT INTO removed_channels (
    user_id,
    channel_id,
    channel_name,
    channel_url,
    removed_by_user_id,
    removal_reason
  ) VALUES (
    p_user_id,
    p_channel_id,
    p_channel_name,
    p_channel_url,
    p_user_id,
    p_removal_reason
  ) RETURNING id INTO v_removed_id;
  
  RETURN v_removed_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Enhanced function with better cleanup (for backward compatibility)
CREATE OR REPLACE FUNCTION remove_channel_complete(
  p_user_id UUID,
  p_channel_id TEXT,
  p_channel_name TEXT,
  p_channel_url TEXT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_removed_id UUID;
  v_previews_deleted INTEGER := 0;
  v_articles_deleted INTEGER := 0;
  v_videos_deleted INTEGER := 0;
  v_youtube_channel_id UUID;
  v_result JSON;
BEGIN
  -- Add to removed_channels table
  SELECT add_removed_channel(
    p_user_id,
    p_channel_id,
    p_channel_name,
    p_channel_url,
    'user_removed'
  ) INTO v_removed_id;
  
  -- Find the YouTube channel record
  SELECT id INTO v_youtube_channel_id
  FROM youtube_channels
  WHERE channel_id = p_channel_id
  AND user_id = p_user_id;
  
  -- Clean up article_previews from this channel
  DELETE FROM article_previews 
  WHERE user_id = p_user_id 
  AND channel_id = p_channel_id;
  GET DIAGNOSTICS v_previews_deleted = ROW_COUNT;
  
  -- Clean up articles from this channel (only if they haven't been published)
  DELETE FROM articles 
  WHERE user_id = p_user_id 
  AND channel_id = p_channel_id
  AND status != 'published';
  GET DIAGNOSTICS v_articles_deleted = ROW_COUNT;
  
  -- Clean up videos from this channel (if videos table exists)
  BEGIN
    DELETE FROM videos 
    WHERE channel_id = p_channel_id;
    GET DIAGNOSTICS v_videos_deleted = ROW_COUNT;
  EXCEPTION
    WHEN undefined_table THEN
      -- videos table doesn't exist, skip this step
      v_videos_deleted := 0;
    WHEN OTHERS THEN
      -- Other error, skip this step
      v_videos_deleted := 0;
  END;
  
  -- Delete the YouTube channel record
  DELETE FROM youtube_channels
  WHERE id = v_youtube_channel_id;
  
  -- Build cleanup result
  v_result := json_build_object(
    'success', true,
    'removed_channel_id', v_removed_id,
    'youtube_channel_deleted', v_youtube_channel_id IS NOT NULL,
    'cleanup_result', json_build_object(
      'previews_deleted', v_previews_deleted,
      'articles_deleted', v_articles_deleted,
      'videos_deleted', v_videos_deleted
    ),
    'message', 'Channel removed and content cleaned up'
  );
  
  RETURN v_result;
END;
$$;

-- =============================================================================
-- STEP 7: CREATE HELPER FUNCTIONS
-- =============================================================================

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
-- STEP 8: GRANT PERMISSIONS
-- =============================================================================

GRANT EXECUTE ON FUNCTION delete_channel_safely(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_channels(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION update_channel_metadata(TEXT, TEXT, TEXT, BIGINT, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION remove_channel_complete(UUID, TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION add_removed_channel(UUID, TEXT, TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION is_channel_removed(UUID, TEXT) TO authenticated;

GRANT ALL ON youtube_channels TO authenticated;
GRANT ALL ON removed_channels TO authenticated;

-- =============================================================================
-- STEP 9: VERIFICATION QUERIES
-- =============================================================================

-- Verify the enhanced table structure
SELECT 
    'ENHANCED YOUTUBE_CHANNELS STRUCTURE' as info,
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
WHERE tablename = 'youtube_channels'
ORDER BY policyname;

-- Check indexes
SELECT 
    'PERFORMANCE INDEXES' as info,
    indexname,
    indexdef
FROM pg_indexes 
WHERE tablename = 'youtube_channels'
ORDER BY indexname;

-- =============================================================================
-- STEP 10: SUCCESS MESSAGE
-- =============================================================================

SELECT 
    '✅ COMPREHENSIVE CHANNEL DELETION FIX APPLIED' as status,
    'Enhanced youtube_channels table created' as table_updated,
    'Comprehensive RLS policies added' as security_enhanced,
    'Safe deletion functions created' as functions_added,
    'System ready for secure channel management' as capability;
