-- Fix the move_approved_preview_to_generation function to handle the timing issue properly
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
    -- Get customer ID
    SELECT id INTO customer_id_var FROM customers WHERE user_id = NEW.user_id LIMIT 1;
    
    -- Create a full article record (always create a new one to avoid conflicts)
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
    
    -- Set the generation_article_id in the NEW record (this will be returned)
    NEW.generation_article_id := article_id_var;
    NEW.moved_to_generation_at := now();
    
    -- Return the updated NEW record
    RETURN NEW;
  END IF;
  
  RETURN NEW;
END;
$$;