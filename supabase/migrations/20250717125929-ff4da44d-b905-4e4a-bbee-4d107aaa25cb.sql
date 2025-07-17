-- Update the trigger function to use the new unified-article-generation function
CREATE OR REPLACE FUNCTION trigger_article_generation()
RETURNS TRIGGER AS $function$
DECLARE
  user_id_var UUID;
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
    
    -- Call the unified-article-generation function with the article_id
    PERFORM net.http_post(
      url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/unified-article-generation',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || COALESCE(service_role_key, 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0ODkzMzg0OCwiZXhwIjoyMDY0NTA5ODQ4fQ.h8vO3KFN5BLWQjzqtGNzJHRjfOVIJx2vOhQmvUbJOBs')
      ),
      body := jsonb_build_object(
        'user_id', user_id_var::text,
        'customer_id', NEW.customer_id::text,
        'article_id', NEW.id::text
      )
    );
    
    RAISE NOTICE 'Triggered unified article generation for article: %', NEW.id;
  END IF;
  
  RETURN NEW;
END;
$function$ LANGUAGE plpgsql;

-- Also update the trigger to handle existing articles that get updated to queued_for_generation
DROP TRIGGER IF EXISTS trigger_article_generation ON articles;
CREATE TRIGGER trigger_article_generation
    AFTER INSERT OR UPDATE ON articles
    FOR EACH ROW
    WHEN (NEW.workflow_stage = 'queued_for_generation')
    EXECUTE FUNCTION trigger_article_generation();