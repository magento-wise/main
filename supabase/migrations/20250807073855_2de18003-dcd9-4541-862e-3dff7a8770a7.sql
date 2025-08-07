-- Fix trigger function to handle correct parameter passing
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
  IF NEW.workflow_stage = 'queued_for_generation' AND (OLD.workflow_stage IS NULL OR OLD.workflow_stage != 'queued_for_generation') THEN
    -- Get the user_id from the linked preview
    IF NEW.preview_id IS NOT NULL THEN
      SELECT * INTO preview_record FROM public.article_previews WHERE id = NEW.preview_id;
      user_id_var := preview_record.user_id;
      
      -- Call the generate-full-article function with service role key
      PERFORM net.http_post(
        url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/generate-full-article',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0ODkzMzg0OCwiZXhwIjoyMDY0NTA5ODQ4fQ.YjAWntwbSwKy4ooJOUGRiKhiXfAXqLdmCLYHW2Ym4CY',
          'Content-Profile', 'public'
        ),
        body := jsonb_build_object(
          'user_id', NEW.customer_id::text,
          'article_id', NEW.id::text,
          'preview_id', NEW.preview_id::text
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

-- Reset any stuck articles to pending status so they can be processed again
UPDATE articles 
SET status = 'pending'
WHERE workflow_stage = 'queued_for_generation' 
  AND status IN ('generating', 'failed')
  AND created_at > NOW() - INTERVAL '24 hours';

-- Also reset any articles that might be stuck in generating_full_article without content
UPDATE articles 
SET 
  status = 'pending',
  workflow_stage = 'queued_for_generation'
WHERE workflow_stage = 'generating_full_article' 
  AND status = 'pending'
  AND (content IS NULL OR content = '')
  AND created_at > NOW() - INTERVAL '2 hours';

-- Move articles with content to awaiting_final_approval
UPDATE articles 
SET 
  workflow_stage = 'awaiting_final_approval',
  status = 'ready_for_review',
  full_article_generated_at = COALESCE(full_article_generated_at, NOW())
WHERE workflow_stage = 'generating_full_article' 
  AND content IS NOT NULL 
  AND LENGTH(content) > 100;