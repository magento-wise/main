-- Fix the sync_article_featured_image function to keep articles in awaiting_final_approval after banner generation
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
      -- FIXED: Keep article in awaiting_final_approval after banner generation (no stage change)
      workflow_stage = CASE 
        WHEN workflow_stage = 'generating_banner' AND content IS NOT NULL THEN 'awaiting_final_approval'
        WHEN workflow_stage IN ('awaiting_banner_approval', 'generating_banner') AND content IS NOT NULL THEN 'awaiting_final_approval'
        ELSE workflow_stage
      END
    WHERE id = NEW.article_id;
    
    -- Log successful progression to final approval (no stage change)
    RAISE NOTICE 'Banner completed for article %, article remains in awaiting final approval', NEW.article_id;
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