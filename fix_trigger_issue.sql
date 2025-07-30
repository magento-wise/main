-- Fix the trigger issue and manually trigger article generation for stuck articles

-- First, let's check what articles are stuck in queued_for_generation
SELECT 
  id, 
  title, 
  workflow_stage, 
  status, 
  content,
  created_at,
  queued_for_generation_at
FROM articles 
WHERE workflow_stage = 'queued_for_generation'
ORDER BY created_at ASC;

-- Check if the trigger function exists and is working
SELECT 
  trigger_name,
  event_manipulation,
  action_statement
FROM information_schema.triggers 
WHERE trigger_name LIKE '%generation%';

-- Fix the trigger function to ensure it works properly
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

-- Ensure the trigger is properly attached
DROP TRIGGER IF EXISTS articles_generation_trigger_insert ON articles;
DROP TRIGGER IF EXISTS articles_generation_trigger_update ON articles;

-- Create the triggers
CREATE TRIGGER articles_generation_trigger_insert
  AFTER INSERT ON public.articles
  FOR EACH ROW
  WHEN (NEW.workflow_stage = 'queued_for_generation')
  EXECUTE FUNCTION public.trigger_article_generation();

CREATE TRIGGER articles_generation_trigger_update
  AFTER UPDATE ON public.articles
  FOR EACH ROW
  WHEN (NEW.workflow_stage = 'queued_for_generation' AND OLD.workflow_stage != 'queued_for_generation')
  EXECUTE FUNCTION public.trigger_article_generation();

-- Now manually trigger generation for any stuck articles by updating them
UPDATE articles 
SET 
  workflow_stage = 'queued_for_generation',
  queued_for_generation_at = NOW()
WHERE workflow_stage = 'queued_for_generation' 
  AND content IS NULL
  AND status = 'pending';

-- Verify the fix worked
SELECT 
  id, 
  title, 
  workflow_stage, 
  status, 
  CASE 
    WHEN content IS NULL THEN 'No content'
    ELSE 'Has content'
  END as content_status
FROM articles 
WHERE workflow_stage = 'queued_for_generation'
ORDER BY created_at ASC; 