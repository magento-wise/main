-- Create channel_preferences table
-- This table stores user preferences for each channel

CREATE TABLE IF NOT EXISTS channel_preferences (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  channel_id TEXT NOT NULL,
  historical_processing_time_range TEXT DEFAULT '6months',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Ensure unique combination of user and channel
  UNIQUE(user_id, channel_id)
);

-- Create indexes for efficient queries
CREATE INDEX IF NOT EXISTS idx_channel_preferences_user_id 
ON channel_preferences(user_id);

CREATE INDEX IF NOT EXISTS idx_channel_preferences_channel_id 
ON channel_preferences(channel_id);

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_channel_preferences_updated_at 
    BEFORE UPDATE ON channel_preferences 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Add RLS policies
ALTER TABLE channel_preferences ENABLE ROW LEVEL SECURITY;

-- Policy to allow users to see only their own preferences
CREATE POLICY "Users can view their own channel preferences" ON channel_preferences
    FOR SELECT USING (auth.uid() = user_id);

-- Policy to allow users to insert their own preferences
CREATE POLICY "Users can insert their own channel preferences" ON channel_preferences
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Policy to allow users to update their own preferences
CREATE POLICY "Users can update their own channel preferences" ON channel_preferences
    FOR UPDATE USING (auth.uid() = user_id);

-- Policy to allow users to delete their own preferences
CREATE POLICY "Users can delete their own channel preferences" ON channel_preferences
    FOR DELETE USING (auth.uid() = user_id);

-- Add comments
COMMENT ON TABLE channel_preferences IS 'Stores user preferences for YouTube channel processing';
COMMENT ON COLUMN channel_preferences.user_id IS 'Reference to the user';
COMMENT ON COLUMN channel_preferences.channel_id IS 'YouTube channel ID';
COMMENT ON COLUMN channel_preferences.historical_processing_time_range IS 'Time range for historical processing (1week, 1month, 3months, 6months, 1year, all)'; 