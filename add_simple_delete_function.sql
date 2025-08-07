-- Simple Channel Deletion Function
-- This function verifies user ownership and deletes the channel

CREATE OR REPLACE FUNCTION simple_delete_channel(
  p_channel_id UUID,
  p_user_id UUID
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_channel_title TEXT;
  v_channel_id TEXT;
BEGIN
  -- Verify channel exists and user owns it
  SELECT title, channel_id INTO v_channel_title, v_channel_id
  FROM youtube_channels
  WHERE id = p_channel_id AND user_id = p_user_id;
  
  IF NOT FOUND THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Channel not found or access denied'
    );
  END IF;
  
  -- Delete the channel
  DELETE FROM youtube_channels
  WHERE id = p_channel_id AND user_id = p_user_id;
  
  -- Return success
  RETURN json_build_object(
    'success', true,
    'channel_title', v_channel_title,
    'channel_id', v_channel_id,
    'message', 'Channel deleted successfully'
  );
  
EXCEPTION
  WHEN OTHERS THEN
    RETURN json_build_object(
      'success', false,
      'error', SQLERRM
    );
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION simple_delete_channel(UUID, UUID) TO authenticated;
