-- Add missing video_title column to article_previews table
ALTER TABLE public.article_previews 
ADD COLUMN video_title TEXT;

-- Add missing video_url column for complete video information
ALTER TABLE public.article_previews 
ADD COLUMN video_url TEXT;

-- Add missing video_uuid column to link to videos table
ALTER TABLE public.article_previews 
ADD COLUMN video_uuid UUID;

-- Update existing records to have proper video titles from video_id
-- This is optional - existing records will work without it
UPDATE public.article_previews 
SET video_title = suggested_title 
WHERE video_title IS NULL AND suggested_title IS NOT NULL;