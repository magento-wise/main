-- Add preview_id field to articles table to link back to article_previews
ALTER TABLE public.articles 
ADD COLUMN IF NOT EXISTS preview_id UUID REFERENCES public.article_previews(id) ON DELETE SET NULL;

-- Add index for better performance
CREATE INDEX IF NOT EXISTS idx_articles_preview_id ON public.articles(preview_id);

-- Update the approve-preview-standalone function to use the correct field name
-- The function should use 'id' from article_previews, not 'article_previews_id' 