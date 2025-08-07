-- Fix YouTube Monitor Edge Function Issues
-- This script adds missing database functions that the Edge Function needs

-- =============================================================================
-- STEP 1: CREATE MISSING HELPER FUNCTIONS
-- =============================================================================

-- Function to get active channels excluding removed ones
CREATE OR REPLACE FUNCTION get_active_channels_excluding_removed(p_user_id UUID)
RETURNS TABLE (
  id UUID,
  channel_id TEXT,
  channel_name TEXT,
  channel_url TEXT,
  user_id UUID,
  active_status BOOLEAN,
  monitoring_status TEXT,
  last_checked_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE,
  updated_at TIMESTAMP WITH TIME ZONE
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    yc.id,
    yc.channel_id,
    yc.channel_name,
    yc.channel_url,
    yc.user_id,
    yc.active_status,
    yc.monitoring_status,
    yc.last_checked_at,
    yc.created_at,
    yc.updated_at
  FROM youtube_channels yc
  WHERE yc.user_id = p_user_id
  AND yc.active_status = true
  AND NOT EXISTS (
    SELECT 1 FROM removed_channels rc 
    WHERE rc.channel_id = yc.channel_id 
    AND rc.user_id = p_user_id
  );
END;
$$;

-- Function to handle monitoring success
CREATE OR REPLACE FUNCTION handle_monitoring_success(
  p_channel_id TEXT,
  p_user_id UUID
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_result JSON;
BEGIN
  -- Update channel monitoring status
  UPDATE youtube_channels 
  SET 
    monitoring_status = 'active',
    last_checked_at = NOW(),
    last_monitoring_error = NULL,
    next_retry_at = NULL,
    retry_attempts = 0,
    updated_at = NOW()
  WHERE channel_id = p_channel_id 
  AND user_id = p_user_id;

  v_result := json_build_object(
    'success', true,
    'channel_id', p_channel_id,
    'user_id', p_user_id,
    'monitoring_status', 'active',
    'updated_at', NOW()
  );

  RETURN v_result;
END;
$$;

-- =============================================================================
-- STEP 2: CREATE REMOVED_CHANNELS TABLE IF IT DOESN'T EXIST
-- =============================================================================

CREATE TABLE IF NOT EXISTS removed_channels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  channel_id TEXT NOT NULL,
  channel_name TEXT,
  channel_url TEXT,
  removed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================================================
-- STEP 3: GRANT PERMISSIONS
-- =============================================================================

GRANT EXECUTE ON FUNCTION get_active_channels_excluding_removed(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION handle_monitoring_success(TEXT, UUID) TO authenticated;
GRANT ALL ON TABLE removed_channels TO authenticated;

-- =============================================================================
-- STEP 4: CREATE RLS POLICIES FOR REMOVED_CHANNELS
-- =============================================================================

ALTER TABLE removed_channels ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own removed channels" ON removed_channels
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own removed channels" ON removed_channels
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- =============================================================================
-- STEP 5: SUCCESS MESSAGE
-- =============================================================================

SELECT 
    '🎯 YOUTUBE MONITOR FUNCTIONS FIXED' as status,
    'Added missing helper functions' as fix,
    'Edge Function should now work properly' as ready_status,
    'System ready for YouTube monitoring' as capability;
