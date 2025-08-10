-- Debug Historical Processing Issues
-- Execute this in Supabase SQL Editor to diagnose the problem

-- =============================================================================
-- STEP 1: CHECK REQUIRED TABLES
-- =============================================================================

SELECT
  'REQUIRED_TABLES_CHECK' as check_name,
  EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'historical_processing_log') as has_processing_log,
  EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'youtube_duration_settings') as has_duration_settings,
  EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'youtube_api_keys') as has_youtube_api_keys,
  EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'openai_api_keys') as has_openai_api_keys;

-- =============================================================================
-- STEP 2: CHECK YOUTUBE API KEYS
-- =============================================================================

-- Check if we have any YouTube API keys
SELECT
  'YOUTUBE_API_KEYS_CHECK' as check_name,
  COUNT(*) as total_api_keys,
  COUNT(CASE WHEN is_active = true THEN 1 END) as active_api_keys,
  COUNT(CASE WHEN is_active = false THEN 1 END) as inactive_api_keys
FROM youtube_api_keys;

-- =============================================================================
-- STEP 3: CHECK DURATION SETTINGS
-- =============================================================================

-- Check if we have duration settings
SELECT
  'DURATION_SETTINGS_CHECK' as check_name,
  COUNT(*) as total_settings,
  COUNT(CASE WHEN user_id IS NULL THEN 1 END) as global_settings,
  COUNT(CASE WHEN user_id IS NOT NULL THEN 1 END) as user_settings
FROM youtube_duration_settings;

-- =============================================================================
-- STEP 4: CHECK YOUTUBE CHANNELS
-- =============================================================================

-- Check if we have any YouTube channels
SELECT
  'YOUTUBE_CHANNELS_CHECK' as check_name,
  COUNT(*) as total_channels,
  COUNT(CASE WHEN active_status = true THEN 1 END) as active_channels,
  COUNT(CASE WHEN active_status = false THEN 1 END) as inactive_channels
FROM youtube_channels;

-- =============================================================================
-- STEP 5: CREATE MISSING TABLES IF NEEDED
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

-- =============================================================================
-- STEP 6: INSERT DEFAULT DATA
-- =============================================================================

-- Insert default duration settings if none exist
INSERT INTO youtube_duration_settings (user_id, min_duration_seconds, max_duration_seconds, shorts_max_duration_seconds, exclude_shorts)
SELECT NULL, 240, 7200, 60, true
WHERE NOT EXISTS (SELECT 1 FROM youtube_duration_settings LIMIT 1);

-- =============================================================================
-- STEP 7: ADD INDEXES FOR PERFORMANCE
-- =============================================================================

-- Add indexes to historical_processing_log
CREATE INDEX IF NOT EXISTS idx_historical_processing_log_user_id ON historical_processing_log(user_id);
CREATE INDEX IF NOT EXISTS idx_historical_processing_log_channel_id ON historical_processing_log(channel_id);
CREATE INDEX IF NOT EXISTS idx_historical_processing_log_status ON historical_processing_log(status);
CREATE INDEX IF NOT EXISTS idx_historical_processing_log_created_at ON historical_processing_log(created_at);

-- Add indexes to youtube_duration_settings
CREATE INDEX IF NOT EXISTS idx_youtube_duration_settings_user_id ON youtube_duration_settings(user_id);

-- =============================================================================
-- STEP 8: ENABLE RLS AND ADD POLICIES
-- =============================================================================

-- Enable RLS on historical_processing_log
ALTER TABLE historical_processing_log ENABLE ROW LEVEL SECURITY;

-- RLS policies for historical_processing_log
CREATE POLICY IF NOT EXISTS "Users can view their own processing logs" ON historical_processing_log
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Users can insert their own processing logs" ON historical_processing_log
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Users can update their own processing logs" ON historical_processing_log
  FOR UPDATE USING (auth.uid() = user_id);

-- Enable RLS on youtube_duration_settings
ALTER TABLE youtube_duration_settings ENABLE ROW LEVEL SECURITY;

-- RLS policies for youtube_duration_settings
CREATE POLICY IF NOT EXISTS "Users can view their own duration settings" ON youtube_duration_settings
  FOR SELECT USING (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY IF NOT EXISTS "Users can insert their own duration settings" ON youtube_duration_settings
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY IF NOT EXISTS "Users can update their own duration settings" ON youtube_duration_settings
  FOR UPDATE USING (auth.uid() = user_id);

-- =============================================================================
-- STEP 9: FINAL VERIFICATION
-- =============================================================================

SELECT
  'FINAL_VERIFICATION' as check_name,
  (SELECT COUNT(*) FROM youtube_api_keys WHERE is_active = true) as active_youtube_keys,
  (SELECT COUNT(*) FROM youtube_duration_settings) as duration_settings_count,
  (SELECT COUNT(*) FROM historical_processing_log) as processing_logs_count,
  (SELECT COUNT(*) FROM youtube_channels WHERE active_status = true) as active_channels_count;

-- =============================================================================
-- SUCCESS MESSAGE
-- =============================================================================

SELECT '✅ Historical processing setup completed! Try the historical processing again.' as status;
