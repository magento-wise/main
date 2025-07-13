-- Update the advance_article_workflow function to set correct workflow stage
CREATE OR REPLACE FUNCTION advance_article_workflow()
RETURNS TRIGGER AS $$
DECLARE
  user_id_var UUID;
BEGIN
  -- When article content is generated, move to awaiting final approval
  IF NEW.content IS NOT NULL AND OLD.content IS NULL THEN
    NEW.workflow_stage := 'awaiting_final_approval';
    NEW.full_article_generated_at := now();
  END IF;
  
  -- When final approval is given, move to banner approval stage
  IF NEW.final_approval_at IS NOT NULL AND OLD.final_approval_at IS NULL THEN
    NEW.workflow_stage := 'awaiting_banner_approval';
    
    -- Get the user_id for this customer
    SELECT user_id INTO user_id_var FROM customers WHERE id = NEW.customer_id;
    
    -- Trigger automatic banner generation
    PERFORM net.http_post(
      url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/generate-banner',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'SUPABASE_SERVICE_ROLE_KEY' LIMIT 1)
      ),
      body := jsonb_build_object(
        'prompt', COALESCE(NEW.title, 'Professional article banner'),
        'articleId', NEW.id::text,
        'customerId', NEW.customer_id::text,
        'userId', user_id_var::text
      )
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
      'Automatic banner generation has started for your approved article: ' || NEW.title,
      jsonb_build_object(
        'article_id', NEW.id,
        'article_title', NEW.title,
        'stage', 'banner_generation'
      )
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create a separate function to handle banner approval and move to publishing queue
CREATE OR REPLACE FUNCTION move_to_publishing_queue()
RETURNS TRIGGER AS $$
DECLARE
  user_id_var UUID;
BEGIN
  -- This function will be called when banner is approved
  -- For now, we'll trigger it when workflow_stage is manually set to 'publishing'
  IF NEW.workflow_stage = 'publishing' AND OLD.workflow_stage != 'publishing' THEN
    -- Get the user_id for this customer
    SELECT user_id INTO user_id_var FROM customers WHERE id = NEW.customer_id;
    
    -- Add to publishing queue
    INSERT INTO publishing_queue (
      article_id,
      customer_id,
      user_id,
      scheduled_date,
      publish_method,
      status
    ) VALUES (
      NEW.id,
      NEW.customer_id,
      user_id_var,
      CASE 
        WHEN NEW.auto_publish_enabled AND NEW.scheduled_publish_date IS NOT NULL 
        THEN NEW.scheduled_publish_date
        ELSE now() + INTERVAL '1 hour' -- Default to 1 hour from now
      END,
      CASE 
        WHEN NEW.auto_publish_enabled THEN 'auto_wordpress'
        ELSE 'manual'
      END,
      'pending'
    );
    
    -- Create notification for publishing queue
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
      'publishing_queue',
      'Article Added to Publishing Queue',
      'Your article "' || NEW.title || '" has been added to the publishing queue.',
      jsonb_build_object(
        'article_id', NEW.id,
        'article_title', NEW.title,
        'stage', 'publishing_queue'
      )
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for moving articles to publishing queue
DROP TRIGGER IF EXISTS trigger_move_to_publishing_queue ON articles;
CREATE TRIGGER trigger_move_to_publishing_queue
  AFTER UPDATE ON articles
  FOR EACH ROW
  EXECUTE FUNCTION move_to_publishing_queue();