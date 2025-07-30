-- Comprehensive fix for article generation workflow issues

-- 1. First, let's check the current state of articles
SELECT 
  id, 
  title, 
  workflow_stage, 
  status, 
  preview_id,
  content,
  created_at,
  queued_for_generation_at
FROM articles 
WHERE workflow_stage = 'queued_for_generation'
ORDER BY created_at ASC;

-- 2. Fix the approve_preview_standalone function to set correct status
CREATE OR REPLACE FUNCTION public.approve_preview_standalone(p_preview_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  preview_record RECORD;
  new_article_id UUID;
  result_data JSONB;
BEGIN
  -- Get the preview record
  SELECT * INTO preview_record
  FROM article_previews 
  WHERE id = p_preview_id;

  -- Check if preview exists
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Preview with id % not found', p_preview_id;
  END IF;
  
  -- Check if preview is in pending status
  IF preview_record.status != 'pending' THEN
    RAISE EXCEPTION 'Preview is not in pending status (current: %)', preview_record.status;
  END IF;

  -- Update the preview to approved status
  UPDATE article_previews 
  SET 
    status = 'approved',
    approved_at = NOW()
  WHERE id = p_preview_id;

  -- Create article record with explicit customer_id from preview
  -- IMPORTANT: Set status = 'pending' so the trigger will fire
  INSERT INTO articles (
    customer_id,
    preview_id,
    title,
    video_id,
    workflow_stage,
    status,
    queued_for_generation_at
  ) VALUES (
    preview_record.customer_id,
    p_preview_id,
    preview_record.suggested_title,
    preview_record.video_id,
    'queued_for_generation',
    'pending', -- Changed from 'generating' to 'pending' to trigger the generation
    NOW()
  ) RETURNING id INTO new_article_id;

  -- Update the preview with the article link
  UPDATE article_previews 
  SET 
    generation_article_id = new_article_id,
    moved_to_generation_at = NOW()
  WHERE id = p_preview_id;

  result_data := jsonb_build_object(
    'success', true,
    'preview_id', p_preview_id,
    'article_id', new_article_id,
    'status', 'approved'
  );

  RETURN result_data;

EXCEPTION 
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Approval failed: % (SQLSTATE: %)', SQLERRM, SQLSTATE;
END;
$$;

-- 3. Fix the trigger function to ensure it works properly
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

-- 4. Ensure the triggers are properly attached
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

-- 5. Fix any existing articles that have wrong status
UPDATE articles 
SET status = 'pending'
WHERE workflow_stage = 'queued_for_generation' 
  AND status = 'generating'
  AND content IS NULL;

-- 6. Manually trigger generation for any stuck articles by updating them
UPDATE articles 
SET 
  workflow_stage = 'queued_for_generation',
  queued_for_generation_at = NOW()
WHERE workflow_stage = 'queued_for_generation' 
  AND content IS NULL
  AND status = 'pending';

-- 7. Verify the fix worked
SELECT 
  id, 
  title, 
  workflow_stage, 
  status, 
  preview_id,
  CASE 
    WHEN content IS NULL THEN 'No content'
    ELSE 'Has content'
  END as content_status
FROM articles 
WHERE workflow_stage = 'queued_for_generation'
ORDER BY created_at ASC;

-- 8. Check if triggers are properly created
SELECT 
  trigger_name,
  event_manipulation,
  action_statement
FROM information_schema.triggers 
WHERE trigger_name LIKE '%generation%'; 