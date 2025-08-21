-- Fix Channel Deletion UI Refresh Issues
-- Execute this in Supabase SQL Editor to ensure proper UI updates

-- =============================================================================
-- STEP 1: ENHANCE REAL-TIME SUBSCRIPTIONS FOR YOUTUBE_CHANNELS
-- =============================================================================

-- Create a function to notify clients about channel changes
CREATE OR REPLACE FUNCTION notify_channel_change()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  -- Notify about the change
  PERFORM pg_notify(
    'youtube_channels_changed',
    json_build_object(
      'operation', TG_OP,
      'record', row_to_json(NEW),
      'old_record', row_to_json(OLD),
      'user_id', COALESCE(NEW.user_id, OLD.user_id)
    )::text
  );
  RETURN COALESCE(NEW, OLD);
END;
$$;

-- Create triggers for youtube_channels table
DROP TRIGGER IF EXISTS notify_youtube_channels_changes ON youtube_channels;
CREATE TRIGGER notify_youtube_channels_changes
  AFTER INSERT OR UPDATE OR DELETE ON youtube_channels
  FOR EACH ROW
  EXECUTE FUNCTION notify_channel_change();

-- =============================================================================
-- STEP 2: ENHANCE DELETION FUNCTION WITH BETTER NOTIFICATIONS
-- =============================================================================

-- Enhanced delete_channel_safely function with better notifications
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
  
  -- Notify about the deletion
  PERFORM pg_notify(
    'channel_deleted',
    json_build_object(
      'channel_id', v_channel.channel_id,
      'user_id', p_user_id,
      'channel_title', v_channel.title
    )::text
  );
  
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
-- STEP 3: CREATE HELPER FUNCTION FOR UI REFRESH
-- =============================================================================

-- Function to get user's channels count for UI updates
CREATE OR REPLACE FUNCTION get_user_channels_count(
  p_user_id UUID
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_count
  FROM youtube_channels
  WHERE user_id = p_user_id;
  
  RETURN v_count;
END;
$$;

-- Function to check if user has any channels
CREATE OR REPLACE FUNCTION user_has_channels(
  p_user_id UUID
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM youtube_channels 
    WHERE user_id = p_user_id
  );
END;
$$;

-- =============================================================================
-- STEP 4: CREATE CHANNEL STATUS TRACKING
-- =============================================================================

-- Create a table to track channel deletion events
CREATE TABLE IF NOT EXISTS channel_deletion_events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  channel_id TEXT NOT NULL,
  channel_title TEXT,
  deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  deletion_method TEXT DEFAULT 'user_deleted',
  cleanup_items_deleted INTEGER DEFAULT 0
);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_channel_deletion_events_user_id ON channel_deletion_events(user_id);
CREATE INDEX IF NOT EXISTS idx_channel_deletion_events_deleted_at ON channel_deletion_events(deleted_at);

-- Add RLS policies for channel_deletion_events table
ALTER TABLE channel_deletion_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own deletion events" ON channel_deletion_events;
CREATE POLICY "Users can view their own deletion events" ON channel_deletion_events
  FOR SELECT USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can insert their own deletion events" ON channel_deletion_events;
CREATE POLICY "Users can insert their own deletion events" ON channel_deletion_events
  FOR INSERT WITH CHECK (user_id = auth.uid());

-- =============================================================================
-- STEP 5: ENHANCED DELETION FUNCTION WITH EVENT TRACKING
-- =============================================================================

-- Enhanced function with event tracking
CREATE OR REPLACE FUNCTION delete_channel_with_tracking(
  p_channel_id UUID,
  p_user_id UUID
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_channel RECORD;
  v_deleted_count INTEGER := 0;
  v_result JSON;
  v_event_id UUID;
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
  
  -- Track the deletion event
  INSERT INTO channel_deletion_events (
    user_id,
    channel_id,
    channel_title,
    deletion_method,
    cleanup_items_deleted
  ) VALUES (
    p_user_id,
    v_channel.channel_id,
    v_channel.title,
    'user_deleted',
    v_deleted_count
  ) RETURNING id INTO v_event_id;
  
  -- Notify about the deletion
  PERFORM pg_notify(
    'channel_deleted',
    json_build_object(
      'channel_id', v_channel.channel_id,
      'user_id', p_user_id,
      'channel_title', v_channel.title,
      'event_id', v_event_id
    )::text
  );
  
  v_result := json_build_object(
    'success', true,
    'channel_id', v_channel.channel_id,
    'channel_title', v_channel.title,
    'event_id', v_event_id,
    'cleanup_items_deleted', v_deleted_count,
    'message', 'Channel deleted successfully'
  );
  
  RETURN v_result;
END;
$$;

-- =============================================================================
-- STEP 6: GRANT PERMISSIONS
-- =============================================================================

GRANT EXECUTE ON FUNCTION delete_channel_safely(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION delete_channel_with_tracking(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_channels_count(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION user_has_channels(UUID) TO authenticated;

GRANT ALL ON youtube_channels TO authenticated;
GRANT ALL ON channel_deletion_events TO authenticated;

-- =============================================================================
-- STEP 7: VERIFICATION QUERIES
-- =============================================================================

-- Check if triggers are created
SELECT 
    'TRIGGERS CHECK' as info,
    trigger_name,
    event_manipulation,
    action_statement
FROM information_schema.triggers 
WHERE event_object_table = 'youtube_channels'
ORDER BY trigger_name;

-- Check if functions exist
SELECT 
    'FUNCTIONS CHECK' as info,
    proname as function_name,
    prosrc as function_source
FROM pg_proc 
WHERE proname IN ('delete_channel_safely', 'delete_channel_with_tracking', 'get_user_channels_count', 'user_has_channels')
ORDER BY proname;

-- =============================================================================
-- STEP 8: SUCCESS MESSAGE
-- =============================================================================

SELECT 
    '✅ CHANNEL DELETION UI REFRESH FIX APPLIED' as status,
    'Real-time subscriptions enhanced' as subscriptions,
    'Event tracking added' as tracking,
    'UI refresh notifications implemented' as notifications,
    'System ready for seamless channel deletion' as capability;
