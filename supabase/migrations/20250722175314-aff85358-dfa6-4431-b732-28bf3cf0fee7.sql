-- Fix the move_approved_preview_to_generation function with proper search_path
CREATE OR REPLACE FUNCTION public.move_approved_preview_to_generation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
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
    SELECT a.id INTO existing_article_id 
    FROM articles a
    JOIN article_previews ap ON a.preview_id = ap.id
    WHERE ap.video_id = NEW.video_id 
      AND a.customer_id = customer_id_var 
    LIMIT 1;
    
    IF existing_article_id IS NOT NULL THEN
      -- Use existing article and link it
      article_id_var := existing_article_id;
      
      -- Update existing article to queued_for_generation stage with PENDING status
      UPDATE articles 
      SET workflow_stage = 'queued_for_generation',
          queued_for_generation_at = now(),
          status = 'pending'
      WHERE id = article_id_var;
      
      RAISE NOTICE 'Linked existing article % to preview %', article_id_var, NEW.id;
    ELSE
      -- Create a new article record with PENDING status (not queued)
      INSERT INTO articles (
        customer_id,
        title,
        preview_id,
        workflow_stage,
        queued_for_generation_at,
        status
      ) VALUES (
        customer_id_var,
        NEW.suggested_title,
        NEW.id,
        'queued_for_generation',
        now(),
        'pending'
      ) RETURNING id INTO article_id_var;
      
      RAISE NOTICE 'Created new article % for preview %', article_id_var, NEW.id;
    END IF;
    
    -- Update the preview with the article link
    UPDATE article_previews 
    SET generation_article_id = article_id_var,
        moved_to_generation_at = now()
    WHERE id = NEW.id;
    
  END IF;
  
  RETURN NEW;
END;
$$;