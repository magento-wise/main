-- PHASE 2: Migrate data and fix relationships
-- This phase migrates existing data to the new structure

-- Step 1: Migrate video data from article_previews to videos table
INSERT INTO public.videos (video_id, channel_name, title, url, duration, created_at)
SELECT DISTINCT 
  ap.video_id,
  COALESCE(ap.channel_name, 'Unknown Channel'),
  COALESCE(ap.suggested_title, 'Unknown Title'),
  CONCAT('https://youtube.com/watch?v=', ap.video_id),
  ap.video_duration,
  ap.created_at
FROM public.article_previews ap
WHERE ap.video_id IS NOT NULL
ON CONFLICT (video_id) DO NOTHING;

-- Step 2: Update articles to reference video_id from previews
UPDATE public.articles 
SET video_id = (
  SELECT ap.video_id 
  FROM public.article_previews ap 
  WHERE ap.generation_article_id = articles.id
)
WHERE video_id IS NULL;

-- Step 3: Sync featured_image_url from article_banners
UPDATE public.articles 
SET featured_image_url = (
  SELECT ab.banner_url 
  FROM public.article_banners ab 
  WHERE ab.article_id = articles.id 
  AND ab.generation_status = 'completed'
  AND ab.is_featured = true
  LIMIT 1
)
WHERE featured_image_url IS NULL;

-- Step 4: Add user_id column to youtube_channels for transition
ALTER TABLE public.youtube_channels 
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

-- Step 5: Migrate youtube_channels data to use user_id
UPDATE public.youtube_channels 
SET user_id = (
  SELECT c.user_id 
  FROM public.customers c 
  WHERE c.id = youtube_channels.customer_id
)
WHERE user_id IS NULL;