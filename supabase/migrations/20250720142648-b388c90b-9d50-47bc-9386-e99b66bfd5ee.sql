-- Fix the trigger conflict by removing conflicting UPDATE logic
-- The trigger should only handle article creation/linking, not status updates

CREATE OR REPLACE FUNCTION move_approved_preview_to_generation()
RETURNS TRIGGER AS $$
DECLARE
  article_id_var UUID;
  customer_id_var UUID;
  existing_article_id UUID;
BEGIN
  -- Only trigger when status changes to 'approved' and no article is linked yet
  IF NEW.status = 'approved' AND OLD.status != 'approved' AND NEW.generation_article_id IS NULL THEN
    -- Get customer ID using the user_id from the preview
    SELECT id INTO customer_id_var FROM customers WHERE user_id = NEW.user_id LIMIT 1;
    
    -- Check if customer was found
    IF customer_id_var IS NULL THEN
      RAISE EXCEPTION 'No customer found for user_id: %', NEW.user_id;
    END IF;
    
    -- Check if article already exists for this video_id and customer
    SELECT id INTO existing_article_id 
    FROM articles 
    WHERE video_id = NEW.video_id 
      AND customer_id = customer_id_var 
    LIMIT 1;
    
    IF existing_article_id IS NOT NULL THEN
      -- Use existing article and link it
      article_id_var := existing_article_id;
      
      -- Update existing article to queued_for_generation stage
      UPDATE articles 
      SET workflow_stage = 'queued_for_generation',
          queued_for_generation_at = now(),
          status = 'queued'
      WHERE id = article_id_var;
      
      RAISE NOTICE 'Linked existing article % to preview %', article_id_var, NEW.id;
    ELSE
      -- Create a new article record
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
      
      RAISE NOTICE 'Created new article % for preview %', article_id_var, NEW.id;
    END IF;
    
    -- Update the preview with the article link using a separate UPDATE
    -- This avoids the conflict since we're in an AFTER trigger
    UPDATE article_previews 
    SET generation_article_id = article_id_var,
        moved_to_generation_at = now()
    WHERE id = NEW.id;
    
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Recreate trigger as AFTER UPDATE to avoid conflicts
DROP TRIGGER IF EXISTS move_approved_preview_to_generation_trigger ON article_previews;
CREATE TRIGGER move_approved_preview_to_generation_trigger
    AFTER UPDATE ON article_previews
    FOR EACH ROW
    EXECUTE FUNCTION move_approved_preview_to_generation();