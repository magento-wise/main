-- Fix database schema to match application expectations

-- Step 1: Ensure articles table has the correct structure
-- The articles table should NOT have video_id or channel_name columns
-- These should come from the relationship through previews

-- Drop any existing video_id or channel_name columns if they exist
ALTER TABLE public.articles DROP COLUMN IF EXISTS video_id CASCADE;
ALTER TABLE public.articles DROP COLUMN IF EXISTS channel_name CASCADE;
ALTER TABLE public.articles DROP COLUMN IF EXISTS featured_image_url CASCADE;

-- Step 2: Ensure preview_id exists in articles table for relationships
ALTER TABLE public.articles 
ADD COLUMN IF NOT EXISTS preview_id UUID REFERENCES public.article_previews(id) ON DELETE SET NULL;

-- Step 3: Update existing articles to link to their previews if not already done
UPDATE public.articles 
SET preview_id = (
  SELECT ap.id 
  FROM public.article_previews ap 
  WHERE ap.generation_article_id = articles.id 
  LIMIT 1
)
WHERE preview_id IS NULL;

-- Step 4: Update the move_approved_preview_to_generation function to work with current schema
CREATE OR REPLACE FUNCTION public.move_approved_preview_to_generation()
RETURNS trigger
LANGUAGE plpgsql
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
        'queued'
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

-- Step 5: Recreate the corrected view to work with current schema
DROP VIEW IF EXISTS public.articles_with_video_info;

CREATE OR REPLACE VIEW public.articles_with_video_info AS
SELECT 
  a.*,
  v.video_id,
  v.title as video_title,
  v.url as video_url,
  ap.summary as preview_summary,
  ap.strategic_value,
  ap.strategic_fit
FROM public.articles a
LEFT JOIN public.article_previews ap ON a.preview_id = ap.id
LEFT JOIN public.videos v ON ap.video_uuid = v.id;

-- Step 6: Update trigger function to use correct schema
CREATE OR REPLACE FUNCTION public.trigger_article_generation()
RETURNS TRIGGER AS $$
DECLARE
  user_id_var UUID;
  preview_record RECORD;
BEGIN
  -- Only trigger when an article is in queued_for_generation stage
  IF NEW.workflow_stage = 'queued_for_generation' THEN
    -- Get the user_id for this customer
    SELECT user_id INTO user_id_var FROM customers WHERE id = NEW.customer_id;
    
    -- Get preview data if linked
    IF NEW.preview_id IS NOT NULL THEN
      SELECT * INTO preview_record FROM article_previews WHERE id = NEW.preview_id;
      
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
$$ LANGUAGE plpgsql;