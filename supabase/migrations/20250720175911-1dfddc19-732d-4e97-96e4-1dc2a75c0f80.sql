-- Remove Process Duplications - Make article_previews the single source for video metadata

-- Step 1: Add preview_id to articles table to establish relationship
ALTER TABLE public.articles 
ADD COLUMN preview_id UUID REFERENCES public.article_previews(id) ON DELETE SET NULL;

-- Step 2: Update existing articles to link to their previews
UPDATE public.articles 
SET preview_id = (
  SELECT ap.id 
  FROM public.article_previews ap 
  WHERE ap.generation_article_id = articles.id 
  LIMIT 1
)
WHERE preview_id IS NULL;

-- Step 3: Remove duplicate video metadata from articles table
-- Keep title as it might be edited during article generation
ALTER TABLE public.articles DROP COLUMN IF EXISTS video_id;
ALTER TABLE public.articles DROP COLUMN IF EXISTS channel_name;
ALTER TABLE public.articles DROP COLUMN IF EXISTS source_channel_id;
ALTER TABLE public.articles DROP COLUMN IF EXISTS video_uuid;

-- Step 4: Create view for easy access to article with video metadata
CREATE OR REPLACE VIEW public.articles_with_video_info AS
SELECT 
  a.*,
  ap.video_id,
  ap.channel_name,
  ap.video_title,
  ap.video_url,
  ap.video_duration,
  ap.summary as preview_summary,
  ap.strategic_value,
  ap.strategic_fit
FROM public.articles a
LEFT JOIN public.article_previews ap ON a.preview_id = ap.id;

-- Step 5: Update article_banners to get video info through relationship
-- Add preview_id to article_banners for direct access
ALTER TABLE public.article_banners 
ADD COLUMN preview_id UUID REFERENCES public.article_previews(id) ON DELETE SET NULL;

-- Update existing banners to link to previews
UPDATE public.article_banners 
SET preview_id = (
  SELECT a.preview_id 
  FROM public.articles a 
  WHERE a.id = article_banners.article_id
)
WHERE preview_id IS NULL;

-- Step 6: Create helper function to get video metadata for banners
CREATE OR REPLACE FUNCTION public.get_video_info_for_banner(banner_id UUID)
RETURNS TABLE(
  video_id TEXT,
  video_title TEXT,
  channel_name TEXT,
  video_url TEXT,
  article_title TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    ap.video_id,
    ap.video_title,
    ap.channel_name,
    ap.video_url,
    a.title as article_title
  FROM public.article_banners ab
  LEFT JOIN public.articles a ON ab.article_id = a.id
  LEFT JOIN public.article_previews ap ON ab.preview_id = ap.id
  WHERE ab.id = banner_id;
END;
$$ LANGUAGE plpgsql STABLE;

-- Step 7: Update move_approved_preview_to_generation function to use new structure
CREATE OR REPLACE FUNCTION public.move_approved_preview_to_generation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  article_id_var UUID;
  customer_id_var UUID;
  existing_article_id UUID;
BEGIN
  -- Only trigger when status changes to 'approved' and no article is linked yet
  IF NEW.status = 'approved' AND OLD.status != 'approved' AND NEW.generation_article_id IS NULL THEN
    -- Get customer ID using the user_id from the preview
    SELECT id INTO customer_id_var FROM customers WHERE user_id = NEW.user_id LIMIT 1;
    
    -- Check if customer was found
    IF customer_id_var IS NULL THEN
      RAISE EXCEPTION 'No customer found for user_id: %', NEW.user_id;
    END IF;
    
    -- Check if article already exists for this preview
    SELECT id INTO existing_article_id 
    FROM articles 
    WHERE preview_id = NEW.id 
    LIMIT 1;
    
    IF existing_article_id IS NOT NULL THEN
      -- Use existing article and link it
      article_id_var := existing_article_id;
      
      -- Update existing article to queued_for_generation stage
      UPDATE articles 
      SET workflow_stage = 'queued_for_generation',
          queued_for_generation_at = now(),
          status = 'queued'
      WHERE id = article_id_var;
      
      RAISE NOTICE 'Linked existing article % to preview %', article_id_var, NEW.id;
    ELSE
      -- Create a new article record with minimal data (video info comes from preview)
      INSERT INTO articles (
        customer_id,
        title,
        preview_id,
        workflow_stage,
        queued_for_generation_at,
        status
      ) VALUES (
        customer_id_var,
        NEW.suggested_title,
        NEW.id,
        'queued_for_generation',
        now(),
        'queued'
      ) RETURNING id INTO article_id_var;
      
      RAISE NOTICE 'Created new article % for preview %', article_id_var, NEW.id;
    END IF;
    
    -- Update the preview with the article link
    UPDATE article_previews 
    SET generation_article_id = article_id_var,
        moved_to_generation_at = now()
    WHERE id = NEW.id;
    
  END IF;
  
  RETURN NEW;
END;
$$;

-- Step 8: Add comments for documentation
COMMENT ON COLUMN public.articles.preview_id IS 'Reference to article_preview containing video metadata';
COMMENT ON VIEW public.articles_with_video_info IS 'Articles joined with video metadata from previews';
COMMENT ON COLUMN public.article_banners.preview_id IS 'Direct reference to preview for video metadata access';
COMMENT ON FUNCTION public.get_video_info_for_banner IS 'Helper function to get complete video info for banner generation';