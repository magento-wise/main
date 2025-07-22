-- Update the trigger_article_generation function to not depend on customers table
CREATE OR REPLACE FUNCTION public.trigger_article_generation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  user_id_var UUID;
  preview_record RECORD;
BEGIN
  -- Only trigger when an article is in queued_for_generation stage
  IF NEW.workflow_stage = 'queued_for_generation' THEN
    -- Get the user_id from the linked preview instead of customers table
    IF NEW.preview_id IS NOT NULL THEN
      SELECT * INTO preview_record FROM public.article_previews WHERE id = NEW.preview_id;
      user_id_var := preview_record.user_id;
      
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
      
      RAISE NOTICE 'Triggered article generation for article: % with preview: %', NEW.id, NEW.preview_id;
    ELSE
      RAISE NOTICE 'No preview linked for article: %', NEW.id;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;