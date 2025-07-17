-- Fix the trigger with proper service role key
CREATE OR REPLACE FUNCTION trigger_article_generation()
RETURNS TRIGGER AS $function$
DECLARE
  user_id_var UUID;
  preview_id_var UUID;
BEGIN
  -- Only trigger when an article is in queued_for_generation stage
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
      -- Call the unified-article-generation function with service role key
      PERFORM net.http_post(
        url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/unified-article-generation',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0ODkzMzg0OCwiZXhwIjoyMDY0NTA5ODQ4fQ.YjAWntwbSwKy4ooJOUGRiKhiXfAXqLdmCLYHW2Ym4CY',
          'Content-Profile', 'public'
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