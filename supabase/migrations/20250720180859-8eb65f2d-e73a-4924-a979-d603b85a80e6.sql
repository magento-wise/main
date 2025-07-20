-- Complete Migration Plan - Fix relationships and clean up duplications

-- Step 1: First ensure preview_id exists in articles table
ALTER TABLE public.articles 
ADD COLUMN IF NOT EXISTS preview_id UUID REFERENCES public.article_previews(id) ON DELETE SET NULL;

-- Step 2: Update existing articles to link to their previews if not already done
UPDATE public.articles 
SET preview_id = (
  SELECT ap.id 
  FROM public.article_previews ap 
  WHERE ap.generation_article_id = articles.id 
  LIMIT 1
)
WHERE preview_id IS NULL;

-- Step 3: Ensure preview_id exists in article_banners table
ALTER TABLE public.article_banners 
ADD COLUMN IF NOT EXISTS preview_id UUID REFERENCES public.article_previews(id) ON DELETE SET NULL;

-- Step 4: Update existing banners to link to previews if not already done
UPDATE public.article_banners 
SET preview_id = (
  SELECT a.preview_id 
  FROM public.articles a 
  WHERE a.id = article_banners.article_id
)
WHERE preview_id IS NULL AND EXISTS (
  SELECT 1 FROM public.articles a WHERE a.id = article_banners.article_id AND a.preview_id IS NOT NULL
);

-- Step 5: Now remove duplicate columns from articles
ALTER TABLE public.articles DROP COLUMN IF EXISTS featured_image_url;
ALTER TABLE public.articles DROP COLUMN IF EXISTS video_id;

-- Step 6: Create the corrected view
DROP VIEW IF EXISTS public.articles_with_video_info;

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

-- Step 7: Update the banner function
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

-- Step 8: Add documentation
COMMENT ON COLUMN public.articles.preview_id IS 'Reference to article_preview containing video metadata';
COMMENT ON COLUMN public.article_banners.preview_id IS 'Direct reference to preview for video metadata access';
COMMENT ON VIEW public.articles_with_video_info IS 'Articles with video metadata joined from videos table through previews';
COMMENT ON FUNCTION public.get_video_info_for_banner IS 'Get video info for banner through preview and videos relationship';