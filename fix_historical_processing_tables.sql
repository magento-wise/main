-- Fix Historical Processing Tables and Functions
-- Execute this in Supabase SQL Editor to fix historical processing errors

-- =============================================================================
-- STEP 1: CREATE MISSING TABLES
-- =============================================================================

-- Create historical_processing_log table if it doesn't exist
CREATE TABLE IF NOT EXISTS historical_processing_log (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  channel_id TEXT NOT NULL,
  channel_name TEXT NOT NULL,
  time_range TEXT NOT NULL,
  time_range_label TEXT NOT NULL,
  videos_processed INTEGER DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  error_message TEXT,
  processing_started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  processing_completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create youtube_duration_settings table if it doesn't exist
CREATE TABLE IF NOT EXISTS youtube_duration_settings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  min_duration_seconds INTEGER DEFAULT 240, -- 4 minutes
  max_duration_seconds INTEGER DEFAULT 7200, -- 2 hours
  shorts_max_duration_seconds INTEGER DEFAULT 60, -- 1 minute
  exclude_shorts BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create youtube_api_keys table if it doesn't exist
CREATE TABLE IF NOT EXISTS youtube_api_keys (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  api_key TEXT NOT NULL UNIQUE,
  is_active BOOLEAN DEFAULT true,
  last_used_at TIMESTAMP WITH TIME ZONE,
  usage_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================================================
-- STEP 2: ADD INDEXES FOR PERFORMANCE
-- =============================================================================

-- Add indexes to historical_processing_log
CREATE INDEX IF NOT EXISTS idx_historical_processing_log_user_id ON historical_processing_log(user_id);
CREATE INDEX IF NOT EXISTS idx_historical_processing_log_channel_id ON historical_processing_log(channel_id);
CREATE INDEX IF NOT EXISTS idx_historical_processing_log_status ON historical_processing_log(status);
CREATE INDEX IF NOT EXISTS idx_historical_processing_log_created_at ON historical_processing_log(created_at);

-- Add indexes to youtube_duration_settings
CREATE INDEX IF NOT EXISTS idx_youtube_duration_settings_user_id ON youtube_duration_settings(user_id);

-- Add indexes to youtube_api_keys
CREATE INDEX IF NOT EXISTS idx_youtube_api_keys_is_active ON youtube_api_keys(is_active);
CREATE INDEX IF NOT EXISTS idx_youtube_api_keys_last_used_at ON youtube_api_keys(last_used_at);

-- =============================================================================
-- STEP 3: INSERT DEFAULT DATA
-- =============================================================================

-- Insert default duration settings if none exist
INSERT INTO youtube_duration_settings (user_id, min_duration_seconds, max_duration_seconds, shorts_max_duration_seconds, exclude_shorts)
SELECT NULL, 240, 7200, 60, true
WHERE NOT EXISTS (SELECT 1 FROM youtube_duration_settings LIMIT 1);

-- =============================================================================
-- STEP 4: CREATE HELPER FUNCTIONS
-- =============================================================================

-- Function to get YouTube API key
CREATE OR REPLACE FUNCTION get_youtube_api_key()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_api_key TEXT;
BEGIN
  -- Get the most recently used active API key
  SELECT api_key INTO v_api_key
  FROM youtube_api_keys
  WHERE is_active = true
  ORDER BY last_used_at ASC NULLS FIRST, created_at ASC
  LIMIT 1;
  
  RETURN v_api_key;
END;
$$;

-- Function to get duration settings
CREATE OR REPLACE FUNCTION get_duration_settings(p_user_id UUID DEFAULT NULL)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_settings JSON;
BEGIN
  -- Get user-specific settings first, then fall back to global settings
  SELECT json_build_object(
    'minDuration', COALESCE(min_duration_seconds, 240),
    'maxDuration', COALESCE(max_duration_seconds, 7200),
    'shortsMaxDuration', COALESCE(shorts_max_duration_seconds, 60),
    'excludeShorts', COALESCE(exclude_shorts, true)
  ) INTO v_settings
  FROM youtube_duration_settings
  WHERE user_id = p_user_id OR user_id IS NULL
  ORDER BY user_id NULLS LAST
  LIMIT 1;
  
  RETURN v_settings;
END;
$$;

-- Function to update API key usage
CREATE OR REPLACE FUNCTION update_api_key_usage(p_api_key TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE youtube_api_keys
  SET last_used_at = NOW(),
      usage_count = usage_count + 1,
      updated_at = NOW()
  WHERE api_key = p_api_key;
END;
$$;

-- =============================================================================
-- STEP 5: GRANT PERMISSIONS
-- =============================================================================

-- Grant permissions on tables
GRANT SELECT, INSERT, UPDATE ON historical_processing_log TO authenticated;
GRANT SELECT, INSERT, UPDATE ON youtube_duration_settings TO authenticated;
GRANT SELECT, INSERT, UPDATE ON youtube_api_keys TO authenticated;

-- Grant permissions on functions
GRANT EXECUTE ON FUNCTION get_youtube_api_key() TO authenticated;
GRANT EXECUTE ON FUNCTION get_duration_settings(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION update_api_key_usage(TEXT) TO authenticated;

-- Grant service role permissions
GRANT ALL ON historical_processing_log TO service_role;
GRANT ALL ON youtube_duration_settings TO service_role;
GRANT ALL ON youtube_api_keys TO service_role;
GRANT EXECUTE ON FUNCTION get_youtube_api_key() TO service_role;
GRANT EXECUTE ON FUNCTION get_duration_settings(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION update_api_key_usage(TEXT) TO service_role;

-- =============================================================================
-- STEP 6: CREATE RLS POLICIES
-- =============================================================================

-- Enable RLS on tables
ALTER TABLE historical_processing_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE youtube_duration_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE youtube_api_keys ENABLE ROW LEVEL SECURITY;

-- Historical processing log policies
CREATE POLICY "Users can view their own processing logs" ON historical_processing_log
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own processing logs" ON historical_processing_log
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own processing logs" ON historical_processing_log
  FOR UPDATE USING (auth.uid() = user_id);

-- Duration settings policies
CREATE POLICY "Users can view their own duration settings" ON youtube_duration_settings
  FOR SELECT USING (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "Users can insert their own duration settings" ON youtube_duration_settings
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own duration settings" ON youtube_duration_settings
  FOR UPDATE USING (auth.uid() = user_id);

-- API keys policies (admin only)
CREATE POLICY "Service role can manage API keys" ON youtube_api_keys
  FOR ALL USING (auth.role() = 'service_role');

-- =============================================================================
-- STEP 7: TEST THE SETUP
-- =============================================================================

-- Test the helper functions
SELECT 
  'HELPER_FUNCTIONS_TEST' as test_name,
  get_youtube_api_key() as api_key_result,
  get_duration_settings() as duration_settings_result;

-- Check table structure
SELECT 
  'TABLE_STRUCTURE_CHECK' as check_name,
  (SELECT COUNT(*) FROM historical_processing_log) as processing_log_count,
  (SELECT COUNT(*) FROM youtube_duration_settings) as duration_settings_count,
  (SELECT COUNT(*) FROM youtube_api_keys) as api_keys_count;

-- =============================================================================
-- STEP 8: SUCCESS MESSAGE
-- =============================================================================

SELECT '✅ Historical processing tables and functions created successfully!' as status;
