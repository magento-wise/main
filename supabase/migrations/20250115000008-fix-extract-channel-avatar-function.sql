-- Fix extract-channel-avatar function to use user_id instead of customer_id
-- This migration updates the function to be consistent with the user_id standardization

-- Drop the existing function
DROP FUNCTION IF EXISTS extract_channel_avatar(uuid, text, text);

-- Create the updated function with user_id parameter
CREATE OR REPLACE FUNCTION extract_channel_avatar(
  p_channel_id text,
  p_user_id uuid,
  p_operation text DEFAULT 'channel_extract'
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  v_channel_record record;
  v_user_record record;
  v_result json;
BEGIN
  -- Get user information
  SELECT * INTO v_user_record
  FROM auth.users
  WHERE id = p_user_id;
  
  IF NOT FOUND THEN
    RETURN json_build_object(
      'success', false,
      'error', 'User not found'
    );
  END IF;
  
  -- Get channel information
  SELECT * INTO v_channel_record
  FROM youtube_channels
  WHERE channel_id = p_channel_id
    AND user_id = p_user_id;
  
  IF NOT FOUND THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Channel not found for this user'
    );
  END IF;
  
  -- Return success with channel data
  RETURN json_build_object(
    'success', true,
    'channelData', json_build_object(
      'id', v_channel_record.channel_id,
      'title', v_channel_record.channel_title,
      'description', v_channel_record.channel_description,
      'avatarUrl', v_channel_record.avatar_url,
      'subscriberCount', v_channel_record.subscriber_count,
      'videoCount', v_channel_record.video_count
    )
  );
  
EXCEPTION
  WHEN OTHERS THEN
    RETURN json_build_object(
      'success', false,
      'error', SQLERRM
    );
END;
$$;

-- Update the extract-channel-avatar Edge Function to use user_id
-- This is a note for manual update of the Edge Function code

-- Verify the function works
SELECT extract_channel_avatar('test_channel_id', '00000000-0000-0000-0000-000000000000');

-- Log the migration
INSERT INTO migration_log (migration_name, applied_at, description)
VALUES (
  '20250115000008-fix-extract-channel-avatar-function',
  NOW(),
  'Fixed extract-channel-avatar function to use user_id instead of customer_id for consistency with user_id standardization'
); 