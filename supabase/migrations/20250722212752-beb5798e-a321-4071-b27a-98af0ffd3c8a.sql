-- Consolidate banner approval into final approval stage
-- Remove awaiting_banner_approval stage and update workflow

-- Move any articles currently in awaiting_banner_approval back to awaiting_final_approval
UPDATE articles 
SET workflow_stage = 'awaiting_final_approval'
WHERE workflow_stage = 'awaiting_banner_approval';

-- Update the advance_article_workflow function to handle banner generation during final approval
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
  
  -- When final approval is given, automatically trigger banner generation AND move to publishing
  IF NEW.final_approval_at IS NOT NULL AND OLD.final_approval_at IS NULL THEN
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

-- Update the banner completion handler to move directly to publishing after banner generation
CREATE OR REPLACE FUNCTION public.handle_banner_completion()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
BEGIN
  -- When a banner is completed, update the article to move to publishing stage
  IF NEW.generation_status = 'completed' AND OLD.generation_status != 'completed' AND NEW.banner_url IS NOT NULL THEN
    -- Update the article to set the featured image and move to publishing stage
    UPDATE articles 
    SET 
      featured_image_url = NEW.banner_url,
      workflow_stage = 'publishing'
    WHERE id = NEW.article_id;
    
    -- Create notification for publishing queue
    INSERT INTO notifications (
      user_id,
      customer_id,
      type,
      title,
      message,
      data
    ) VALUES (
      (SELECT user_id FROM customers WHERE id = NEW.customer_id),
      NEW.customer_id,
      'article_queued_for_publishing',
      'Article Ready for Publishing',
      'Your article with generated banner is now in the publishing queue.',
      jsonb_build_object(
        'article_id', NEW.article_id,
        'banner_url', NEW.banner_url
      )
    );
  END IF;
  
  RETURN NEW;
END;
$function$;