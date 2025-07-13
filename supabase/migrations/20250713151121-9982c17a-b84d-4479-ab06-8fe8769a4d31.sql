-- Update the advance_article_workflow function to include automatic banner generation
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
  
  -- When final approval is given, move to publishing queue AND trigger banner generation
  IF NEW.final_approval_at IS NOT NULL AND OLD.final_approval_at IS NULL THEN
    NEW.workflow_stage := 'queued_for_publishing';
    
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
    
    -- Trigger automatic banner generation
    -- We'll use pg_net to call the generate-banner edge function asynchronously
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