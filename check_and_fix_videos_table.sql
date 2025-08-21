-- Check and Fix Videos Table for Full Video Transcripts
-- This script will diagnose and fix issues with the videos table

-- Step 1: Check if videos table exists and its structure
DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'videos') THEN
        RAISE NOTICE 'videos table exists';
    ELSE
        RAISE NOTICE 'videos table does not exist - creating it';
    END IF;
END $$;

-- Step 2: Create videos table if it doesn't exist (with proper structure)
CREATE TABLE IF NOT EXISTS public.videos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  video_id TEXT NOT NULL,
  channel_id TEXT,
  channel_name TEXT,
  title TEXT,
  url TEXT,
  transcript TEXT, -- FULL VIDEO TRANSCRIPT HERE
  duration TEXT,
  description TEXT,
  thumbnail_url TEXT,
  view_count INTEGER DEFAULT 0,
  published_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, video_id)
);

-- Step 3: Add transcript column if it doesn't exist
ALTER TABLE videos ADD COLUMN IF NOT EXISTS transcript TEXT;

-- Step 4: Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_videos_video_id ON videos(video_id);
CREATE INDEX IF NOT EXISTS idx_videos_user_id ON videos(user_id);
CREATE INDEX IF NOT EXISTS idx_videos_transcript ON videos(transcript) WHERE transcript IS NOT NULL;

-- Step 5: Enable RLS if not already enabled
ALTER TABLE videos ENABLE ROW LEVEL SECURITY;

-- Step 6: Create RLS policies if they don't exist
DROP POLICY IF EXISTS "Users can view their own videos" ON videos;
CREATE POLICY "Users can view their own videos" ON videos
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own videos" ON videos;
CREATE POLICY "Users can insert their own videos" ON videos
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own videos" ON videos;
CREATE POLICY "Users can update their own videos" ON videos
  FOR UPDATE USING (auth.uid() = user_id);

-- Step 7: Create helper functions for transcript management
CREATE OR REPLACE FUNCTION get_video_transcript(p_video_id TEXT, p_user_id UUID DEFAULT NULL)
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  video_transcript TEXT;
BEGIN
  IF p_user_id IS NOT NULL THEN
    -- Get transcript for specific user
    SELECT transcript INTO video_transcript
    FROM videos
    WHERE video_id = p_video_id AND user_id = p_user_id;
  ELSE
    -- Get transcript for any user (for backward compatibility)
    SELECT transcript INTO video_transcript
    FROM videos
    WHERE video_id = p_video_id
    LIMIT 1;
  END IF;
  
  RETURN video_transcript;
END;
$$;

CREATE OR REPLACE FUNCTION update_video_transcript(p_video_id TEXT, p_transcript TEXT, p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
AS $$
BEGIN
  INSERT INTO videos (video_id, transcript, user_id, created_at)
  VALUES (p_video_id, p_transcript, p_user_id, NOW())
  ON CONFLICT (user_id, video_id) DO UPDATE SET
    transcript = p_transcript,
    updated_at = NOW();
  
  RETURN TRUE;
EXCEPTION
  WHEN OTHERS THEN
    RETURN FALSE;
END;
$$;

-- Step 8: Grant permissions
GRANT EXECUTE ON FUNCTION get_video_transcript(TEXT, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION update_video_transcript(TEXT, TEXT, UUID) TO authenticated;

-- Step 9: Create a view for easy transcript access
CREATE OR REPLACE VIEW user_video_transcripts AS
SELECT 
  video_id,
  title,
  channel_name,
  transcript,
  created_at,
  updated_at
FROM videos
WHERE user_id = auth.uid()
  AND transcript IS NOT NULL 
  AND transcript != '';

-- Step 10: Check current data in videos table
SELECT 
  'Current videos table status:' as info,
  COUNT(*) as total_videos,
  COUNT(CASE WHEN transcript IS NOT NULL AND transcript != '' THEN 1 END) as videos_with_transcripts,
  COUNT(CASE WHEN transcript IS NULL OR transcript = '' THEN 1 END) as videos_without_transcripts
FROM videos;

-- Step 11: Show sample transcripts (if any exist)
SELECT 
  'Sample transcripts:' as info,
  video_id,
  LEFT(transcript, 100) || '...' as transcript_preview,
  LENGTH(transcript) as transcript_length
FROM videos 
WHERE transcript IS NOT NULL 
  AND transcript != ''
LIMIT 5;

-- Step 12: Final status
SELECT 'Videos table setup complete - ready for full video transcripts' as status;
