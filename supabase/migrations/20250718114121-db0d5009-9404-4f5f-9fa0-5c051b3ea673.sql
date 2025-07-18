-- Fix the trigger function to properly handle the preview-to-article conversion
CREATE OR REPLACE FUNCTION public.move_approved_preview_to_generation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  article_id_var UUID;
  customer_id_var UUID;
BEGIN
  -- Only trigger when status changes to 'approved'
  IF NEW.status = 'approved' AND OLD.status != 'approved' THEN
    -- Get customer ID using the user_id from the preview
    SELECT id INTO customer_id_var FROM customers WHERE user_id = NEW.user_id LIMIT 1;
    
    -- Check if customer was found
    IF customer_id_var IS NULL THEN
      RAISE EXCEPTION 'No customer found for user_id: %', NEW.user_id;
      RETURN NEW;
    END IF;
    
    -- Create a full article record
    INSERT INTO articles (
      customer_id,
      title,
      video_id,
      channel_name,
      workflow_stage,
      queued_for_generation_at,
      status
    ) VALUES (
      customer_id_var,
      NEW.suggested_title,
      NEW.video_id,
      NEW.channel_name,
      'queued_for_generation',
      now(),
      'queued'
    ) RETURNING id INTO article_id_var;
    
    -- Update the preview with the article ID and timestamp
    NEW.generation_article_id := article_id_var;
    NEW.moved_to_generation_at := now();
    
    -- Log success for debugging
    RAISE NOTICE 'Successfully created article % for preview %', article_id_var, NEW.id;
    
    RETURN NEW;
  END IF;
  
  RETURN NEW;
END;
$$;