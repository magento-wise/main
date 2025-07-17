-- Fix the trigger to use the correct service role key
CREATE OR REPLACE FUNCTION trigger_article_generation()
RETURNS TRIGGER AS $function$
DECLARE
  user_id_var UUID;
  preview_id_var UUID;
  service_role_key TEXT;
BEGIN
  -- Only trigger when an article is created with queued_for_generation stage
  IF NEW.workflow_stage = 'queued_for_generation' AND OLD.id IS NULL THEN
    -- Get the service role key from the vault
    SELECT decrypted_secret INTO service_role_key 
    FROM vault.decrypted_secrets 
    WHERE name = 'SUPABASE_SERVICE_ROLE_KEY' 
    LIMIT 1;
    
    -- Get the user_id for this customer
    SELECT user_id INTO user_id_var FROM customers WHERE id = NEW.customer_id;
    
    -- Find the approved preview that created this article using video_id and title
    SELECT id INTO preview_id_var 
    FROM article_previews 
    WHERE video_id = NEW.video_id 
    AND suggested_title = NEW.title
    AND status = 'approved' 
    LIMIT 1;
    
    -- If we found a preview, call the generate-articles function
    IF preview_id_var IS NOT NULL THEN
      -- Call the generate-articles function
      PERFORM net.http_post(
        url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/generate-articles',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer ' || COALESCE(service_role_key, 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0ODkzMzg0OCwiZXhwIjoyMDY0NTA5ODQ4fQ.h8vO3KFN5BLWQjzqtGNzJHRjfOVIJx2vOhQmvUbJOBs')
        ),
        body := jsonb_build_object(
          'user_id', user_id_var::text,
          'customer_id', NEW.customer_id::text,
          'preview_ids', jsonb_build_array(preview_id_var::text)
        )
      );
      
      RAISE NOTICE 'Triggered article generation for article: % with preview: %', NEW.id, preview_id_var;
    ELSE
      RAISE NOTICE 'No approved preview found for article: % with video_id: % and title: %', NEW.id, NEW.video_id, NEW.title;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$function$ LANGUAGE plpgsql SECURITY DEFINER;