-- Move all articles from awaiting_banner_approval to publishing stage
UPDATE articles 
SET workflow_stage = 'publishing'
WHERE workflow_stage = 'awaiting_banner_approval';

-- Update any triggers and functions that reference awaiting_banner_approval
-- Remove the awaiting_banner_approval stage from sync_article_featured_image function
CREATE OR REPLACE FUNCTION public.sync_article_featured_image()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
  -- When a banner is completed, update the article's featured_image_url
  IF NEW.generation_status = 'completed' AND NEW.banner_url IS NOT NULL THEN
    UPDATE articles 
    SET 
      featured_image_url = NEW.banner_url,
      banner_id = NEW.id,
      -- Move directly to publishing instead of awaiting_banner_approval
      workflow_stage = CASE 
        WHEN workflow_stage = 'generating_banner' AND content IS NOT NULL THEN 'publishing'
        WHEN workflow_stage IN ('generating_banner') AND content IS NOT NULL THEN 'publishing'
        ELSE workflow_stage
      END
    WHERE id = NEW.article_id;
    
    -- Log successful progression to publishing
    RAISE NOTICE 'Banner completed for article %, article moved to publishing', NEW.article_id;
  END IF;
  
  -- When a banner URL is updated, sync with article
  IF OLD.banner_url IS DISTINCT FROM NEW.banner_url AND NEW.generation_status = 'completed' THEN
    UPDATE articles 
    SET featured_image_url = NEW.banner_url
    WHERE banner_id = NEW.id;
  END IF;
  
  RETURN NEW;
END;
$function$;