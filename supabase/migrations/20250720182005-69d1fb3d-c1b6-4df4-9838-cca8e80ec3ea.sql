-- Drop and recreate the helper function with correct parameter naming
DROP FUNCTION IF EXISTS public.get_video_info_for_banner(UUID);

CREATE OR REPLACE FUNCTION public.get_video_info_for_banner(p_banner_id UUID)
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
  WHERE ab.id = p_banner_id;
END;
$$ LANGUAGE plpgsql STABLE;