-- Fix the article workflow by ensuring content generation happens automatically
-- when an article is created from an approved preview

-- First, update the advance_article_workflow function to handle the queued_for_generation stage
CREATE OR REPLACE FUNCTION advance_article_workflow()
RETURNS TRIGGER AS $function$
DECLARE
  user_id_var UUID;
BEGIN
  -- When article content is generated, move to awaiting final approval
  IF NEW.content IS NOT NULL AND (OLD.content IS NULL OR OLD.content = '') THEN
    NEW.workflow_stage := 'awaiting_final_approval';
    NEW.full_article_generated_at := now();
  END IF;
  
  -- When final approval is given, move to banner approval stage
  IF NEW.final_approval_at IS NOT NULL AND OLD.final_approval_at IS NULL THEN
    NEW.workflow_stage := 'awaiting_banner_approval';
    
    -- Get the user_id for this customer
    SELECT user_id INTO user_id_var FROM customers WHERE id = NEW.customer_id;
    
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
      'Ready for Banner Generation',
      'Your approved article "' || NEW.title || '" is ready for banner generation.',
      jsonb_build_object(
        'article_id', NEW.id,
        'article_title', NEW.title,
        'stage', 'banner_generation'
      )
    );
    
    -- Trigger banner generation automatically
    PERFORM net.http_post(
      url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/generate-banner',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || current_setting('app.service_role_key', true)
      ),
      body := jsonb_build_object(
        'articleId', NEW.id::text,
        'userId', user_id_var::text,
        'customerId', NEW.customer_id::text
      )
    );
  END IF;
  
  RETURN NEW;
END;
$function$ LANGUAGE plpgsql;

-- Create a new function to trigger article generation when an article is created
CREATE OR REPLACE FUNCTION trigger_article_generation()
RETURNS TRIGGER AS $function$
DECLARE
  user_id_var UUID;
  preview_id_var UUID;
BEGIN
  -- Only trigger when an article is created with queued_for_generation stage
  IF NEW.workflow_stage = 'queued_for_generation' AND OLD.id IS NULL THEN
    -- Get the user_id for this customer
    SELECT user_id INTO user_id_var FROM customers WHERE id = NEW.customer_id;
    
    -- Find the approved preview that created this article
    SELECT id INTO preview_id_var 
    FROM article_previews 
    WHERE generation_article_id = NEW.id 
    AND status = 'approved' 
    LIMIT 1;
    
    -- Call the generate-articles function
    PERFORM net.http_post(
      url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/generate-articles',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || current_setting('app.service_role_key', true)
      ),
      body := jsonb_build_object(
        'user_id', user_id_var::text,
        'customer_id', NEW.customer_id::text,
        'preview_ids', jsonb_build_array(preview_id_var::text)
      )
    );
    
    RAISE NOTICE 'Triggered article generation for article: % with preview: %', NEW.id, preview_id_var;
  END IF;
  
  RETURN NEW;
END;
$function$ LANGUAGE plpgsql;

-- Drop the existing trigger if it exists
DROP TRIGGER IF EXISTS trigger_article_generation ON articles;

-- Create the trigger for article generation
CREATE TRIGGER trigger_article_generation
  AFTER INSERT ON articles
  FOR EACH ROW
  EXECUTE FUNCTION trigger_article_generation();