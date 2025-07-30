-- CENTRALIZE YOUTUBE TRANSCRIPTS - Single Source of Truth
-- This migration consolidates all transcript storage into the videos table

-- Step 1: Ensure videos table exists and has proper structure
CREATE TABLE IF NOT EXISTS public.videos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE, -- USER ISOLATION
  video_id TEXT NOT NULL,
  channel_id TEXT,
  channel_name TEXT,
  title TEXT,
  url TEXT,
  transcript TEXT, -- SINGLE SOURCE OF TRUTH for transcripts
  duration TEXT,
  description TEXT,
  thumbnail_url TEXT,
  view_count INTEGER DEFAULT 0,
  published_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, video_id) -- Ensure one transcript per user per video
);

-- Step 2: Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_videos_video_id ON videos(video_id);
CREATE INDEX IF NOT EXISTS idx_videos_user_id ON videos(user_id);
CREATE INDEX IF NOT EXISTS idx_videos_transcript ON videos(transcript) WHERE transcript IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_videos_user_video ON videos(user_id, video_id);

-- Step 3: Migrate transcripts from content_queue to videos table
INSERT INTO videos (user_id, video_id, channel_name, title, url, transcript, created_at)
SELECT DISTINCT
  cq.client_id as user_id, -- Use client_id as user_id
  cq.video_id,
  cq.channel,
  cq.video_title,
  cq.video_url,
  cq.transcript,
  cq.created_at
FROM content_queue cq
WHERE cq.video_id IS NOT NULL 
  AND cq.transcript IS NOT NULL
  AND cq.transcript != ''
  AND cq.client_id IS NOT NULL
ON CONFLICT (user_id, video_id) DO UPDATE SET
  transcript = COALESCE(EXCLUDED.transcript, videos.transcript),
  updated_at = NOW();

-- Step 4: Migrate transcripts from articles table to videos table
INSERT INTO videos (user_id, video_id, channel_name, title, transcript, created_at)
SELECT DISTINCT
  a.customer_id as user_id, -- Use customer_id as user_id
  a.video_id,
  a.channel_name,
  a.title,
  a.transcript,
  a.created_at
FROM articles a
WHERE a.video_id IS NOT NULL 
  AND a.transcript IS NOT NULL
  AND a.transcript != ''
  AND a.customer_id IS NOT NULL
ON CONFLICT (user_id, video_id) DO UPDATE SET
  transcript = COALESCE(EXCLUDED.transcript, videos.transcript),
  updated_at = NOW();

-- Step 5: Migrate transcripts from youtube_videos table to videos table
INSERT INTO videos (user_id, video_id, title, transcript, created_at)
SELECT DISTINCT
  yc.user_id, -- Get user_id from youtube_channels
  yv.video_id,
  yv.title,
  yv.transcript,
  yv.created_at
FROM youtube_videos yv
JOIN youtube_channels yc ON yv.channel_id = yc.id
WHERE yv.video_id IS NOT NULL 
  AND yv.transcript IS NOT NULL
  AND yv.transcript != ''
  AND yc.user_id IS NOT NULL
ON CONFLICT (user_id, video_id) DO UPDATE SET
  transcript = COALESCE(EXCLUDED.transcript, videos.transcript),
  updated_at = NOW();

-- Step 6: Remove transcript columns from other tables (keep for backward compatibility but mark as deprecated)
-- Note: We'll keep the columns but add comments indicating they're deprecated

COMMENT ON COLUMN content_queue.transcript IS 'DEPRECATED: Use videos.transcript instead. This column will be removed in future migration.';
COMMENT ON COLUMN articles.transcript IS 'DEPRECATED: Use videos.transcript instead. This column will be removed in future migration.';
COMMENT ON COLUMN youtube_videos.transcript IS 'DEPRECATED: Use videos.transcript instead. This column will be removed in future migration.';

-- Step 7: Create a function to get transcript from centralized location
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

-- Step 8: Create a function to update transcript in centralized location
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

-- Step 9: Create RLS policies for videos table
ALTER TABLE videos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own videos" ON videos
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own videos" ON videos
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own videos" ON videos
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own videos" ON videos
  FOR DELETE USING (auth.uid() = user_id);

-- Step 10: Add realtime for live updates
ALTER PUBLICATION supabase_realtime ADD TABLE videos;
ALTER TABLE videos REPLICA IDENTITY FULL;

-- Step 11: Create a view for easy transcript access (user-specific)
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

-- Step 12: Add comments for documentation
COMMENT ON TABLE videos IS 'Centralized storage for all YouTube video data including transcripts with user isolation';
COMMENT ON COLUMN videos.user_id IS 'User who owns this video transcript';
COMMENT ON COLUMN videos.transcript IS 'Single source of truth for YouTube video transcripts';
COMMENT ON COLUMN videos.video_id IS 'YouTube video ID (unique per user)';
COMMENT ON FUNCTION get_video_transcript IS 'Get transcript for a specific video_id from centralized storage';
COMMENT ON FUNCTION update_video_transcript IS 'Update transcript for a specific video_id in centralized storage';
COMMENT ON VIEW user_video_transcripts IS 'View for easy access to current user video transcripts'; 