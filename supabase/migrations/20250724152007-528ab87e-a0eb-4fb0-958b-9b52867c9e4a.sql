-- Enable RLS on the articles_with_video_info view
ALTER VIEW public.articles_with_video_info SET (security_invoker = true);

-- Alternative: Enable RLS on the view directly 
ALTER TABLE public.articles_with_video_info ENABLE ROW LEVEL SECURITY;

-- Add RLS policy to the view to match the articles table policy
CREATE POLICY "Users can view articles with video info associated with their previews" 
ON public.articles_with_video_info
FOR SELECT 
USING (EXISTS ( 
  SELECT 1
  FROM article_previews
  WHERE ((article_previews.generation_article_id = articles_with_video_info.id) AND (article_previews.user_id = auth.uid()))
));