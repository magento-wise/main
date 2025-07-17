-- Fix the trigger function to handle both INSERT and UPDATE operations
CREATE OR REPLACE FUNCTION trigger_article_generation()
RETURNS TRIGGER AS $function$
DECLARE
  user_id_var UUID;
  preview_id_var UUID;
BEGIN
  -- Only trigger when an article is in queued_for_generation stage
  -- Handle both INSERT (new articles) and UPDATE (existing articles being re-triggered)
  IF NEW.workflow_stage = 'queued_for_generation' THEN
    -- Get the user_id for this customer
    SELECT user_id INTO user_id_var FROM customers WHERE id = NEW.customer_id;
    
    -- Find the approved preview that created this article using video_id and title
    SELECT id INTO preview_id_var 
    FROM article_previews 
    WHERE video_id = NEW.video_id 
    AND suggested_title = NEW.title
    AND status = 'approved' 
    LIMIT 1;
    
    -- If we found a preview, call the unified-article-generation function
    IF preview_id_var IS NOT NULL THEN
      -- Call the unified-article-generation function
      PERFORM net.http_post(
        url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/unified-article-generation',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer ' || current_setting('app.service_role_key', true)
        ),
        body := jsonb_build_object(
          'user_id', user_id_var::text,
          'customer_id', NEW.customer_id::text,
          'article_id', NEW.id::text
        )
      );
      
      RAISE NOTICE 'Triggered article generation for article: % with preview: %', NEW.id, preview_id_var;
    ELSE
      RAISE NOTICE 'No approved preview found for article: % with video_id: % and title: %', NEW.id, NEW.video_id, NEW.title;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$function$ LANGUAGE plpgsql;