-- Update the sync_article_featured_image function to set articles to awaiting_banner_approval instead of awaiting_final_approval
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
      -- FIXED: Keep article in awaiting_banner_approval for user review after banner generation
      workflow_stage = CASE 
        WHEN workflow_stage = 'generating_banner' AND content IS NOT NULL THEN 'awaiting_banner_approval'
        WHEN workflow_stage IN ('awaiting_banner_approval', 'generating_banner') AND content IS NOT NULL THEN 'awaiting_banner_approval'
        ELSE workflow_stage
      END
    WHERE id = NEW.article_id;
    
    -- Log successful progression to banner approval
    RAISE NOTICE 'Banner completed for article %, article now awaiting banner approval', NEW.article_id;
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