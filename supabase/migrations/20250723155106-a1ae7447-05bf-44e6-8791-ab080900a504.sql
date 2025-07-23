-- Fix the workflow progression to ensure articles move to "awaiting_final_approval" 
-- when both content AND banner are generated from New Suggestions approval

-- First, let's update the sync_article_featured_image function to properly handle workflow progression
CREATE OR REPLACE FUNCTION public.sync_article_featured_image()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  -- When a banner is completed, update the article's featured_image_url
  IF NEW.generation_status = 'completed' AND NEW.banner_url IS NOT NULL THEN
    UPDATE articles 
    SET 
      featured_image_url = NEW.banner_url,
      banner_id = NEW.id,
      -- FIXED: Auto-advance to awaiting_final_approval when banner is completed AND article has content
      workflow_stage = CASE 
        WHEN workflow_stage = 'generating_banner' AND content IS NOT NULL THEN 'awaiting_final_approval'
        WHEN workflow_stage IN ('awaiting_banner_approval', 'generating_banner') AND content IS NOT NULL THEN 'awaiting_final_approval'
        ELSE workflow_stage
      END
    WHERE id = NEW.article_id;
    
    -- Log successful progression to final approval
    RAISE NOTICE 'Banner completed for article %, article now awaiting final approval', NEW.article_id;
  END IF;
  
  -- When a banner URL is updated, sync with article
  IF OLD.banner_url IS DISTINCT FROM NEW.banner_url AND NEW.generation_status = 'completed' THEN
    UPDATE articles 
    SET featured_image_url = NEW.banner_url
    WHERE banner_id = NEW.id;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Fix articles that are currently stuck in awaiting_banner_approval but have both content and banner
-- These should be moved to awaiting_final_approval for user review
UPDATE articles 
SET workflow_stage = 'awaiting_final_approval'
WHERE workflow_stage = 'awaiting_banner_approval' 
  AND content IS NOT NULL 
  AND featured_image_url IS NOT NULL;

-- Ensure the trigger is active
DROP TRIGGER IF EXISTS sync_article_featured_image_trigger ON article_banners;
CREATE TRIGGER sync_article_featured_image_trigger
  AFTER UPDATE ON article_banners
  FOR EACH ROW
  EXECUTE FUNCTION sync_article_featured_image();