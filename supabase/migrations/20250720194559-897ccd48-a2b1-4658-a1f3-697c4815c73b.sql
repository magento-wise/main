-- Step 1: Add missing channel_name column to article_previews table
ALTER TABLE public.article_previews 
ADD COLUMN IF NOT EXISTS channel_name TEXT;

-- Step 2: Update existing records with channel names from videos table
UPDATE public.article_previews 
SET channel_name = v.channel_name
FROM public.videos v
WHERE article_previews.video_id = v.video_id 
AND article_previews.channel_name IS NULL;

-- Step 3: Update existing records with channel names from youtube_channels table for remaining null values
UPDATE public.article_previews 
SET channel_name = yc.channel_title
FROM public.youtube_channels yc
WHERE article_previews.channel_name IS NULL
AND EXISTS (
  SELECT 1 FROM public.videos v 
  WHERE v.video_id = article_previews.video_id 
  AND v.channel_id = yc.channel_id
);

-- Step 4: Create index for better performance
CREATE INDEX IF NOT EXISTS idx_article_previews_channel_name 
ON public.article_previews(channel_name);

-- Step 5: Create index for video_id lookups
CREATE INDEX IF NOT EXISTS idx_article_previews_video_id 
ON public.article_previews(video_id);