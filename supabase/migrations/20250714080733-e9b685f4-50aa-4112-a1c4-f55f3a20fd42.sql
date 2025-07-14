-- Fix Article Pipeline Flow - Remove Conflicting Triggers and Implement Sequential Progression

-- First, drop all existing conflicting triggers
DROP TRIGGER IF EXISTS trigger_advance_article_workflow ON articles;
DROP TRIGGER IF EXISTS trigger_move_to_publishing_queue ON articles;

-- Create a single, comprehensive workflow function that handles sequential progression
CREATE OR REPLACE FUNCTION public.handle_article_workflow_progression()
RETURNS TRIGGER AS $$
DECLARE
  user_id_var UUID;
BEGIN
  -- Get the user_id for this customer
  SELECT user_id INTO user_id_var FROM customers WHERE id = NEW.customer_id;
  
  -- Stage 1: When article content is generated, move to awaiting final approval
  IF NEW.content IS NOT NULL AND (OLD.content IS NULL OR OLD.content = '') THEN
    NEW.workflow_stage := 'awaiting_final_approval';
    NEW.full_article_generated_at := now();
    
    -- Create notification for final approval needed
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
      'final_approval',
      'Article Ready for Final Review',
      'Your article "' || NEW.title || '" is ready for final approval.',
      jsonb_build_object(
        'article_id', NEW.id,
        'article_title', NEW.title,
        'stage', 'awaiting_final_approval'
      )
    );
  END IF;
  
  -- Stage 2: When final approval is given, move ONLY to banner approval stage
  IF NEW.final_approval_at IS NOT NULL AND OLD.final_approval_at IS NULL THEN
    NEW.workflow_stage := 'awaiting_banner_approval';
    
    -- Create notification for banner generation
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
        'stage', 'awaiting_banner_approval'
      )
    );
  END IF;
  
  -- Stage 3: When banner is approved, move to publishing queue
  -- This will be triggered when featured_image_url is set and workflow_stage is updated to 'publishing'
  IF NEW.workflow_stage = 'publishing' AND OLD.workflow_stage = 'awaiting_banner_approval' THEN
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
      'Your article "' || NEW.title || '" with banner has been added to the publishing queue.',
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

-- Create single trigger for sequential workflow progression
CREATE TRIGGER trigger_article_workflow_progression
  BEFORE UPDATE ON articles
  FOR EACH ROW
  EXECUTE FUNCTION handle_article_workflow_progression();

-- Create banner generation edge function caller for automatic banner generation
CREATE OR REPLACE FUNCTION public.trigger_banner_generation()
RETURNS TRIGGER AS $$
DECLARE
  user_id_var UUID;
BEGIN
  -- Only trigger when article moves to awaiting_banner_approval
  IF NEW.workflow_stage = 'awaiting_banner_approval' AND OLD.workflow_stage != 'awaiting_banner_approval' THEN
    -- Get the user_id for this customer
    SELECT user_id INTO user_id_var FROM customers WHERE id = NEW.customer_id;
    
    -- Here we would call the banner generation edge function
    -- For now, we'll just log that banner generation should start
    RAISE NOTICE 'Banner generation should be triggered for article: %', NEW.id;
    
    -- Update article to show banner generation is in progress
    NEW.workflow_stage := 'generating_banner';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for automatic banner generation
CREATE TRIGGER trigger_auto_banner_generation
  AFTER UPDATE ON articles
  FOR EACH ROW
  EXECUTE FUNCTION trigger_banner_generation();