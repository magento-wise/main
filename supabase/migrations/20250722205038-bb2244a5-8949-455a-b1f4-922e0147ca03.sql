-- Merge banner approval stage into final approval stage
-- This migration consolidates the banner approval workflow into the final approval stage

-- Update the advance_article_workflow function to trigger banner generation during final approval
CREATE OR REPLACE FUNCTION public.advance_article_workflow()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
DECLARE
  user_id_var UUID;
  function_url TEXT;
  request_payload JSONB;
BEGIN
  -- When article content is generated, move to awaiting final approval
  IF NEW.content IS NOT NULL AND (OLD.content IS NULL OR OLD.content = '') THEN
    NEW.workflow_stage := 'awaiting_final_approval';
    NEW.full_article_generated_at := now();
  END IF;
  
  -- When final approval is given, automatically trigger banner generation AND set final approval
  IF NEW.final_approval_at IS NOT NULL AND OLD.final_approval_at IS NULL THEN
    -- Keep in awaiting_final_approval stage (no longer move to banner approval)
    -- The banner will be generated automatically in the background
    
    -- Get the user_id for this customer
    SELECT user_id INTO user_id_var FROM customers WHERE id = NEW.customer_id;
    
    -- Set workflow stage to generating_banner temporarily while banner generates
    NEW.workflow_stage := 'generating_banner';
    
    -- Prepare the payload for the edge function
    request_payload := jsonb_build_object(
      'articleId', NEW.id::text,
      'userId', user_id_var::text,
      'customerId', NEW.customer_id::text
    );
    
    -- Build the function URL
    function_url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/auto-banner-generation';
    
    -- Call the auto-banner-generation edge function asynchronously
    PERFORM net.http_post(
      url := function_url,
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key', true)
      ),
      body := request_payload
    );
    
    -- Create a notification for banner generation
    INSERT INTO notifications (
      user_id,
      customer_id,
      type,
      title,
      message,
      data
    ) VALUES (
      user_id_var,
      NEW.customer_id,
      'banner_generation',
      'Banner Generation Started',
      'Banner generation started for approved article "' || NEW.title || '".',
      jsonb_build_object(
        'article_id', NEW.id,
        'article_title', NEW.title,
        'stage', 'banner_generation'
      )
    );
  END IF;
  
  RETURN NEW;
END;
$function$;

-- Create a new function to handle banner completion and move back to final approval
CREATE OR REPLACE FUNCTION public.handle_banner_completion()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
BEGIN
  -- When a banner is completed, update the article to show it's ready for final approval with banner
  IF NEW.generation_status = 'completed' AND OLD.generation_status != 'completed' AND NEW.banner_url IS NOT NULL THEN
    -- Update the article to set the featured image and move back to awaiting_final_approval
    UPDATE articles 
    SET 
      featured_image_url = NEW.banner_url,
      workflow_stage = 'awaiting_final_approval'
    WHERE id = NEW.article_id;
  END IF;
  
  RETURN NEW;
END;
$function$;

-- Create trigger for banner completion
DROP TRIGGER IF EXISTS on_banner_completion ON article_banners;
CREATE TRIGGER on_banner_completion
  AFTER UPDATE ON article_banners
  FOR EACH ROW
  EXECUTE FUNCTION handle_banner_completion();

-- Update existing articles that are in awaiting_banner_approval to awaiting_final_approval
UPDATE articles 
SET workflow_stage = 'awaiting_final_approval'
WHERE workflow_stage = 'awaiting_banner_approval';