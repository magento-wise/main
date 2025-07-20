-- Fix duplicated video/channel data - Create single source of truth
-- Step 1: Create videos table as single source of truth
CREATE TABLE IF NOT EXISTS public.videos (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  video_id TEXT NOT NULL UNIQUE,
  channel_id TEXT,
  channel_name TEXT,
  title TEXT,
  url TEXT,
  transcript TEXT,
  duration TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Step 2: Create index for performance
CREATE INDEX IF NOT EXISTS idx_videos_video_id ON videos(video_id);
CREATE INDEX IF NOT EXISTS idx_videos_channel_id ON videos(channel_id);

-- Step 3: Populate videos table from existing article_previews data
INSERT INTO videos (video_id, channel_name, title, url)
SELECT DISTINCT
  ap.video_id,
  ap.channel_name,
  ap.video_title,
  ap.video_url
FROM article_previews ap
WHERE ap.video_id IS NOT NULL
ON CONFLICT (video_id) DO UPDATE SET
  channel_name = COALESCE(EXCLUDED.channel_name, videos.channel_name),
  title = COALESCE(EXCLUDED.title, videos.title),
  url = COALESCE(EXCLUDED.url, videos.url);

-- Step 4: Populate videos table from articles data (for any missing videos)
INSERT INTO videos (video_id, channel_name)
SELECT DISTINCT
  a.video_id,
  a.channel_name
FROM articles a
WHERE a.video_id IS NOT NULL
  AND a.video_id NOT IN (SELECT video_id FROM videos WHERE video_id IS NOT NULL)
ON CONFLICT (video_id) DO UPDATE SET
  channel_name = COALESCE(EXCLUDED.channel_name, videos.channel_name);

-- Step 5: Add video_uuid column to article_previews
ALTER TABLE article_previews ADD COLUMN IF NOT EXISTS video_uuid UUID;

-- Step 6: Populate video_uuid in article_previews
UPDATE article_previews 
SET video_uuid = (
  SELECT v.id 
  FROM videos v 
  WHERE v.video_id = article_previews.video_id
)
WHERE video_uuid IS NULL AND video_id IS NOT NULL;

-- Step 7: Add video_uuid column to articles
ALTER TABLE articles ADD COLUMN IF NOT EXISTS video_uuid UUID;

-- Step 8: Populate video_uuid in articles
UPDATE articles 
SET video_uuid = (
  SELECT v.id 
  FROM videos v 
  WHERE v.video_id = articles.video_id
)
WHERE video_uuid IS NULL AND video_id IS NOT NULL;

-- Step 9: Add foreign key constraints
ALTER TABLE article_previews 
ADD CONSTRAINT article_previews_video_uuid_fkey 
FOREIGN KEY (video_uuid) REFERENCES videos(id) ON DELETE SET NULL;

ALTER TABLE articles 
ADD CONSTRAINT articles_video_uuid_fkey 
FOREIGN KEY (video_uuid) REFERENCES videos(id) ON DELETE SET NULL;

-- Step 10: Enable RLS on videos table
ALTER TABLE videos ENABLE ROW LEVEL SECURITY;

-- Step 11: Create RLS policies for videos table
CREATE POLICY "Videos are publicly readable" 
ON videos FOR SELECT 
USING (true);

CREATE POLICY "System can manage videos" 
ON videos FOR ALL 
USING (true)
WITH CHECK (true);

-- Step 12: Remove duplicated columns from article_previews
ALTER TABLE article_previews 
DROP COLUMN IF EXISTS video_title,
DROP COLUMN IF EXISTS video_url,
DROP COLUMN IF EXISTS channel_name;

-- Step 13: Remove duplicated columns from articles
ALTER TABLE articles 
DROP COLUMN IF EXISTS channel_name;

-- Step 14: Create function to update videos timestamp
CREATE OR REPLACE FUNCTION public.update_videos_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Step 15: Create trigger for videos timestamp
CREATE TRIGGER update_videos_updated_at
    BEFORE UPDATE ON videos
    FOR EACH ROW
    EXECUTE FUNCTION update_videos_updated_at();

-- Step 16: Add comments for documentation
COMMENT ON TABLE videos IS 'Single source of truth for video metadata across the system';
COMMENT ON COLUMN article_previews.video_uuid IS 'Reference to videos table - replaces direct video fields';
COMMENT ON COLUMN articles.video_uuid IS 'Reference to videos table - replaces direct video fields';