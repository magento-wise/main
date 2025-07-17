-- Fix the move_approved_preview_to_generation trigger function to ensure it always creates an article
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
    
    -- Create a full article record (even if one already exists)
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
    
    -- Update the preview with the generation article ID and timestamp
    UPDATE article_previews SET 
      generation_article_id = article_id_var,
      moved_to_generation_at = now()
    WHERE id = NEW.id;
    
    -- Return the updated record
    RETURN NEW;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Drop the existing trigger if it exists
DROP TRIGGER IF EXISTS on_article_preview_approved ON article_previews;

-- Add the trigger to the article_previews table
CREATE TRIGGER on_article_preview_approved
AFTER UPDATE ON article_previews
FOR EACH ROW
EXECUTE FUNCTION move_approved_preview_to_generation();