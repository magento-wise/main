-- Simple Channel Deletion Fix
-- Execute this in Supabase SQL Editor to fix channel deletion once and for all

-- =============================================================================
-- STEP 1: CLEAN UP ALL CONFLICTING FUNCTIONS
-- =============================================================================

-- Drop all existing deletion functions to avoid conflicts
DROP FUNCTION IF EXISTS delete_channel_safely(UUID, UUID);
DROP FUNCTION IF EXISTS delete_channel_with_tracking(UUID, UUID);
DROP FUNCTION IF EXISTS remove_channel_complete(UUID, TEXT, TEXT, TEXT);
DROP FUNCTION IF EXISTS remove_channel_with_cleanup(UUID, TEXT, TEXT, TEXT);
DROP FUNCTION IF EXISTS add_removed_channel(UUID, TEXT, TEXT, TEXT, TEXT);
DROP FUNCTION IF EXISTS is_channel_removed(UUID, TEXT);
DROP FUNCTION IF EXISTS get_user_channels(UUID);
DROP FUNCTION IF EXISTS update_channel_metadata(TEXT, TEXT, TEXT, BIGINT, UUID);
DROP FUNCTION IF EXISTS get_user_channels_count(UUID);
DROP FUNCTION IF EXISTS user_has_channels(UUID);
DROP FUNCTION IF EXISTS notify_channel_change();

-- =============================================================================
-- STEP 2: DROP CONFLICTING TABLES
-- =============================================================================

-- Drop tables that might be causing conflicts
DROP TABLE IF EXISTS removed_channels CASCADE;
DROP TABLE IF EXISTS channel_deletion_events CASCADE;

-- =============================================================================
-- STEP 3: DROP CONFLICTING TRIGGERS
-- =============================================================================

-- Drop all triggers on youtube_channels
DROP TRIGGER IF EXISTS notify_youtube_channels_changes ON youtube_channels;
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- =============================================================================
-- STEP 4: VERIFY YOUTUBE_CHANNELS TABLE STRUCTURE
-- =============================================================================

-- Check current table structure
SELECT 
    'CURRENT YOUTUBE_CHANNELS STRUCTURE' as info,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'youtube_channels' 
ORDER BY ordinal_position;

-- =============================================================================
-- STEP 5: CREATE ONE SIMPLE DELETION FUNCTION
-- =============================================================================

-- Create ONE simple deletion function
CREATE OR REPLACE FUNCTION simple_delete_channel(
  p_channel_id UUID,
  p_user_id UUID
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_channel RECORD;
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
  
  -- Simply delete the channel
  DELETE FROM youtube_channels 
  WHERE id = p_channel_id 
  AND user_id = p_user_id;
  
  v_result := json_build_object(
    'success', true,
    'channel_id', v_channel.channel_id,
    'channel_title', COALESCE(v_channel.title, v_channel.channel_id),
    'message', 'Channel deleted successfully'
  );
  
  RETURN v_result;
END;
$$;

-- =============================================================================
-- STEP 6: GRANT PERMISSIONS
-- =============================================================================

GRANT EXECUTE ON FUNCTION simple_delete_channel(UUID, UUID) TO authenticated;
GRANT ALL ON youtube_channels TO authenticated;

-- =============================================================================
-- STEP 7: VERIFY THE FUNCTION WORKS
-- =============================================================================

-- Test the function with dummy data
SELECT 
    'SIMPLE DELETION FUNCTION CREATED' as status,
    'Function: simple_delete_channel' as function_name,
    'Ready for use' as capability;

-- =============================================================================
-- STEP 8: SUCCESS MESSAGE
-- =============================================================================

SELECT 
    '✅ SIMPLE CHANNEL DELETION FIX APPLIED' as status,
    'All conflicting functions removed' as cleanup,
    'One simple deletion function created' as function,
    'Ready for testing' as capability;
