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

-- Step 6: Reset corrupted channel statistics
UPDATE public.youtube_channels 
SET 
  articles_generated = (
    SELECT COUNT(*) 
    FROM public.articles a 
    JOIN public.customers c ON a.customer_id = c.id
    WHERE c.user_id = youtube_channels.user_id
  ),
  last_check_articles_count = (
    SELECT COUNT(*) 
    FROM public.articles a 
    JOIN public.customers c ON a.customer_id = c.id
    WHERE c.user_id = youtube_channels.user_id
  ),
  updated_at = NOW()
WHERE articles_generated = 0 OR last_check_articles_count = 0;

-- Step 7: Reset processing event tracking for clean restart
DELETE FROM public.processing_events 
WHERE created_at < NOW() - INTERVAL '24 hours';

-- Step 8: Update system health check to enable monitoring
UPDATE public.system_config 
SET 
  enable_auto_monitoring = true,
  last_global_check = NOW(),
  updated_at = NOW()
WHERE id = (SELECT id FROM public.system_config ORDER BY id DESC LIMIT 1);

-- Step 9: Ensure there's a system config record if none exists
INSERT INTO public.system_config (
  enable_auto_monitoring,
  last_global_check,
  monitoring_interval_hours,
  default_content_priority,
  max_concurrent_processing
) 
SELECT 
  true,
  NOW(),
  1,
  50,
  5
WHERE NOT EXISTS (SELECT 1 FROM public.system_config);

-- Step 10: Clean up any stuck article workflow stages
UPDATE public.articles 
SET workflow_stage = 'draft'
WHERE workflow_stage IN ('queued_for_generation', 'generating') 
AND created_at < NOW() - INTERVAL '2 hours';

-- Step 11: Reset any stuck article previews
UPDATE public.article_previews 
SET status = 'pending'
WHERE status = 'processing' 
AND created_at < NOW() - INTERVAL '1 hour';