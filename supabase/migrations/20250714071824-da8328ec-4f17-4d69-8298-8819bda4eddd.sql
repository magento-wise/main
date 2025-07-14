-- Fix the advance_article_workflow trigger to properly detect content generation
CREATE OR REPLACE FUNCTION public.advance_article_workflow()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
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
  END IF;
  
  RETURN NEW;
END;
$function$;