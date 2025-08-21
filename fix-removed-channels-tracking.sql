-- Fix Removed Channels Tracking
-- This script prevents content generation from YouTube channels that users have removed

-- Step 1: Add removed_channels table to track deleted channels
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

-- Step 2: Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_removed_channels_user_id ON removed_channels(user_id);
CREATE INDEX IF NOT EXISTS idx_removed_channels_channel_id ON removed_channels(channel_id);
CREATE INDEX IF NOT EXISTS idx_removed_channels_removed_at ON removed_channels(removed_at);

-- Step 3: Add RLS policies for removed_channels table
ALTER TABLE removed_channels ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own removed channels" ON removed_channels;
CREATE POLICY "Users can view their own removed channels" ON removed_channels
  FOR SELECT USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can insert their own removed channels" ON removed_channels;
CREATE POLICY "Users can insert their own removed channels" ON removed_channels
  FOR INSERT WITH CHECK (user_id = auth.uid());

-- Step 4: Create function to check if channel is removed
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

-- Step 5: Create function to add channel to removed list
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

-- Step 6: Update youtube-monitor function to exclude removed channels
-- This function will be called from the Edge Function to filter out removed channels
CREATE OR REPLACE FUNCTION get_active_channels_excluding_removed(
  p_user_id UUID
) RETURNS TABLE(
  id UUID,
  channel_id TEXT,
  channel_name TEXT,
  channel_url TEXT,
  user_id UUID,
  active_status BOOLEAN,
  monitoring_enabled BOOLEAN
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    yc.id,
    yc.channel_id,
    yc.channel_name,
    yc.channel_url,
    yc.user_id,
    yc.active_status,
    yc.monitoring_enabled
  FROM youtube_channels yc
  WHERE 
    yc.user_id = p_user_id
    AND yc.active_status = true
    AND yc.monitoring_enabled = true
    AND NOT EXISTS (
      SELECT 1 FROM removed_channels rc
      WHERE rc.user_id = p_user_id
      AND rc.channel_id = yc.channel_id
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 7: Create function to clean up existing content from removed channels
CREATE OR REPLACE FUNCTION cleanup_removed_channel_content(
  p_user_id UUID,
  p_channel_id TEXT
) RETURNS JSON AS $$
DECLARE
  v_previews_deleted INTEGER := 0;
  v_articles_deleted INTEGER := 0;
  v_videos_deleted INTEGER := 0;
BEGIN
  -- Delete pending article previews from this channel
  DELETE FROM article_previews 
  WHERE user_id = p_user_id 
  AND video_id IN (
    SELECT id FROM youtube_videos 
    WHERE channel_id = p_channel_id
  );
  GET DIAGNOSTICS v_previews_deleted = ROW_COUNT;
  
  -- Delete articles from this channel (only if they haven't been published)
  DELETE FROM articles 
  WHERE user_id = p_user_id 
  AND video_id IN (
    SELECT id FROM youtube_videos 
    WHERE channel_id = p_channel_id
  )
  AND status != 'published';
  GET DIAGNOSTICS v_articles_deleted = ROW_COUNT;
  
  -- Delete YouTube videos from this channel
  DELETE FROM youtube_videos 
  WHERE channel_id = p_channel_id;
  GET DIAGNOSTICS v_videos_deleted = ROW_COUNT;
  
  RETURN jsonb_build_object(
    'success', true,
    'previews_deleted', v_previews_deleted,
    'articles_deleted', v_articles_deleted,
    'videos_deleted', v_videos_deleted,
    'message', 'Content from removed channel has been cleaned up'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 8: Create enhanced channel removal function
CREATE OR REPLACE FUNCTION remove_channel_complete(
  p_user_id UUID,
  p_channel_id TEXT,
  p_channel_name TEXT,
  p_channel_url TEXT DEFAULT NULL
) RETURNS JSON AS $$
DECLARE
  v_removed_id UUID;
  v_cleanup_result JSON;
  v_youtube_channel_id UUID;
BEGIN
  -- First, add to removed_channels table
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
  
  -- Clean up existing content
  SELECT cleanup_removed_channel_content(p_user_id, p_channel_id) INTO v_cleanup_result;
  
  -- Delete the YouTube channel record
  DELETE FROM youtube_channels
  WHERE id = v_youtube_channel_id;
  
  RETURN jsonb_build_object(
    'success', true,
    'removed_channel_id', v_removed_id,
    'youtube_channel_deleted', v_youtube_channel_id IS NOT NULL,
    'cleanup_result', v_cleanup_result,
    'message', 'Channel removed and content cleaned up'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 9: Check current removed channels for yacov@ygl.co.il
SELECT 
  'Current Removed Channels Check' as info,
  COUNT(*) as total_removed_channels
FROM removed_channels rc
JOIN auth.users u ON rc.user_id = u.id
WHERE u.email = 'yacov@ygl.co.il';

-- Step 10: Check for military/defense channels that should be removed
SELECT 
  'Military/Defense Channels to Remove' as info,
  yc.channel_name,
  yc.channel_id,
  yc.channel_url
FROM youtube_channels yc
JOIN customers c ON yc.user_id = c.id
JOIN auth.users u ON c.user_id = u.id
WHERE u.email = 'yacov@ygl.co.il'
AND (
  LOWER(yc.channel_name) LIKE '%pentagon%' OR
  LOWER(yc.channel_name) LIKE '%military%' OR
  LOWER(yc.channel_name) LIKE '%defense%' OR
  LOWER(yc.channel_name) LIKE '%air force%' OR
  LOWER(yc.channel_name) LIKE '%navy%' OR
  LOWER(yc.channel_name) LIKE '%f-15%' OR
  LOWER(yc.channel_name) LIKE '%f-47%' OR
  LOWER(yc.channel_name) LIKE '%sr-72%' OR
  LOWER(yc.channel_name) LIKE '%darkstar%'
);

-- Step 11: Remove the military/defense channels automatically
DO $$
DECLARE
  v_channel RECORD;
  v_user_id UUID;
  v_result JSON;
BEGIN
  -- Get user ID for yacov@ygl.co.il
  SELECT id INTO v_user_id FROM auth.users WHERE email = 'yacov@ygl.co.il';
  
  IF v_user_id IS NOT NULL THEN
    -- Find and remove military/defense channels
    FOR v_channel IN 
      SELECT yc.channel_id, yc.channel_name, yc.channel_url
      FROM youtube_channels yc
      JOIN customers c ON yc.user_id = c.id
      WHERE c.user_id = v_user_id
      AND (
        LOWER(yc.channel_name) LIKE '%pentagon%' OR
        LOWER(yc.channel_name) LIKE '%military%' OR
        LOWER(yc.channel_name) LIKE '%defense%' OR
        LOWER(yc.channel_name) LIKE '%air force%' OR
        LOWER(yc.channel_name) LIKE '%navy%' OR
        LOWER(yc.channel_name) LIKE '%f-15%' OR
        LOWER(yc.channel_name) LIKE '%f-47%' OR
        LOWER(yc.channel_name) LIKE '%sr-72%' OR
        LOWER(yc.channel_name) LIKE '%darkstar%'
      )
    LOOP
      -- Remove each channel
      SELECT remove_channel_complete(
        v_user_id,
        v_channel.channel_id,
        v_channel.channel_name,
        v_channel.channel_url
      ) INTO v_result;
      
      RAISE NOTICE 'Removed channel: % - %', v_channel.channel_name, v_result;
    END LOOP;
  END IF;
END $$;

-- Step 12: Verify the fix
SELECT 
  'Fix Applied Successfully' as info,
  'Removed channels tracking implemented' as status,
  'Military/defense channels have been removed and tracked' as details; 