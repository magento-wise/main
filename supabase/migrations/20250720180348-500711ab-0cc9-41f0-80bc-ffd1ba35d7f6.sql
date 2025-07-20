-- Complete Phase 3: Clean Up Duplications - Remove remaining duplicate columns

-- Step 1: Check if featured_image_url is still needed in articles table
-- Since we now have banner_id relationship, we can remove featured_image_url
ALTER TABLE public.articles DROP COLUMN IF EXISTS featured_image_url;

-- Step 2: Remove any remaining video metadata columns from articles
-- These should now come through the preview_id relationship
ALTER TABLE public.articles DROP COLUMN IF EXISTS video_id;

-- Step 3: Update the articles_with_video_info view to handle missing video_title column
-- First drop the existing view that's causing issues
DROP VIEW IF EXISTS public.articles_with_video_info;

-- Create a corrected view that gets video info from the videos table through video_uuid
CREATE OR REPLACE VIEW public.articles_with_video_info AS
SELECT 
  a.*,
  v.video_id,
  v.title as video_title,
  v.url as video_url,
  ap.summary as preview_summary,
  ap.strategic_value,
  ap.strategic_fit
FROM public.articles a
LEFT JOIN public.article_previews ap ON a.preview_id = ap.id
LEFT JOIN public.videos v ON ap.video_uuid = v.id;

-- Step 4: Update the banner function to work with the corrected schema
CREATE OR REPLACE FUNCTION public.get_video_info_for_banner(banner_id UUID)
RETURNS TABLE(
  video_id TEXT,
  video_title TEXT,
  video_url TEXT,
  article_title TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    v.video_id,
    v.title as video_title,
    v.url as video_url,
    a.title as article_title
  FROM public.article_banners ab
  LEFT JOIN public.articles a ON ab.article_id = a.id
  LEFT JOIN public.article_previews ap ON ab.preview_id = ap.id
  LEFT JOIN public.videos v ON ap.video_uuid = v.id
  WHERE ab.id = banner_id;
END;
$$ LANGUAGE plpgsql STABLE;

-- Step 5: Add comments
COMMENT ON VIEW public.articles_with_video_info IS 'Articles with video metadata joined from videos table through previews';
COMMENT ON FUNCTION public.get_video_info_for_banner IS 'Get video info for banner through preview and videos relationship';