-- Fix Historical Processing for Channels Page
-- Ensure all required tables and functions exist

-- Step 1: Check if historical_processing_log table exists
SELECT 'CHECKING TABLES' as step,
       EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'historical_processing_log') as has_processing_log,
       EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'channel_preferences') as has_channel_preferences;

-- Step 2: Create historical_processing_log table if it doesn't exist
CREATE TABLE IF NOT EXISTS historical_processing_log (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL,
  channel_id TEXT NOT NULL,
  time_range_days INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  total_videos INTEGER DEFAULT 0,
  processed_videos INTEGER DEFAULT 0,
  error_message TEXT,
  started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 3: Create channel_preferences table if it doesn't exist
CREATE TABLE IF NOT EXISTS channel_preferences (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL,
  channel_id TEXT NOT NULL,
  historical_processing_time_range TEXT DEFAULT '3months',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, channel_id)
);

-- Step 4: Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_historical_processing_log_user_id ON historical_processing_log(user_id);
CREATE INDEX IF NOT EXISTS idx_historical_processing_log_channel_id ON historical_processing_log(channel_id);
CREATE INDEX IF NOT EXISTS idx_historical_processing_log_status ON historical_processing_log(status);
CREATE INDEX IF NOT EXISTS idx_historical_processing_log_created_at ON historical_processing_log(created_at);

CREATE INDEX IF NOT EXISTS idx_channel_preferences_user_id ON channel_preferences(user_id);
CREATE INDEX IF NOT EXISTS idx_channel_preferences_channel_id ON channel_preferences(channel_id);

-- Step 5: Grant permissions
GRANT ALL ON TABLE historical_processing_log TO authenticated;
GRANT ALL ON TABLE historical_processing_log TO service_role;
GRANT ALL ON TABLE historical_processing_log TO anon;

GRANT ALL ON TABLE channel_preferences TO authenticated;
GRANT ALL ON TABLE channel_preferences TO service_role;
GRANT ALL ON TABLE channel_preferences TO anon;

-- Step 6: Enable RLS
ALTER TABLE historical_processing_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE channel_preferences ENABLE ROW LEVEL SECURITY;

-- Step 7: Create RLS policies
DROP POLICY IF EXISTS "Users can view their own processing logs" ON historical_processing_log;
CREATE POLICY "Users can view their own processing logs" ON historical_processing_log
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own processing logs" ON historical_processing_log;
CREATE POLICY "Users can insert their own processing logs" ON historical_processing_log
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own processing logs" ON historical_processing_log;
CREATE POLICY "Users can update their own processing logs" ON historical_processing_log
  FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view their own channel preferences" ON channel_preferences;
CREATE POLICY "Users can view their own channel preferences" ON channel_preferences
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own channel preferences" ON channel_preferences;
CREATE POLICY "Users can insert their own channel preferences" ON channel_preferences
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own channel preferences" ON channel_preferences;
CREATE POLICY "Users can update their own channel preferences" ON channel_preferences
  FOR UPDATE USING (auth.uid() = user_id);

-- Step 8: Check YouTube API keys
SELECT 'YOUTUBE API KEYS CHECK' as step,
       COUNT(*) as total_keys,
       COUNT(*) FILTER (WHERE api_key LIKE 'AIza%') as valid_format_keys
FROM youtube_api_keys;

-- Step 9: Check current channels
SELECT 'CURRENT CHANNELS' as step,
       COUNT(*) as total_channels,
       COUNT(*) FILTER (WHERE active_status = true) as active_channels
FROM youtube_channels;

-- Step 10: Show sample data
SELECT 'SAMPLE DATA' as step,
       (SELECT COUNT(*) FROM historical_processing_log) as processing_logs,
       (SELECT COUNT(*) FROM channel_preferences) as channel_preferences;

-- Step 11: Verification
SELECT 'VERIFICATION' as step,
       CASE 
         WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'historical_processing_log')
         THEN '✅ historical_processing_log table exists'
         ELSE '❌ historical_processing_log table missing'
       END as processing_log_status,
       CASE 
         WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'channel_preferences')
         THEN '✅ channel_preferences table exists'
         ELSE '❌ channel_preferences table missing'
       END as preferences_status,
       CASE 
         WHEN (SELECT COUNT(*) FROM youtube_api_keys WHERE api_key LIKE 'AIza%') > 0
         THEN '✅ YouTube API keys available'
         ELSE '❌ No YouTube API keys found'
       END as api_keys_status;
