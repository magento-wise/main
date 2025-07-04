-- Add video_duration column to article_previews table
ALTER TABLE public.article_previews 
ADD COLUMN video_duration TEXT;