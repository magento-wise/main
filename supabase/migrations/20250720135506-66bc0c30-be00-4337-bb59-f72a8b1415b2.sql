-- Fix Article/Preview Database Conflicts
-- Step 1: Clean up confusing foreign key relationships

-- Remove the ambiguous article_id field from article_previews 
-- Keep only generation_article_id as the clear link to articles
ALTER TABLE article_previews DROP COLUMN IF EXISTS article_id;

-- Step 2: Add proper indexes for performance
CREATE INDEX IF NOT EXISTS idx_article_previews_generation_article_id 
ON article_previews(generation_article_id);

CREATE INDEX IF NOT EXISTS idx_article_previews_video_id 
ON article_previews(video_id);

CREATE INDEX IF NOT EXISTS idx_articles_workflow_stage 
ON articles(workflow_stage);

CREATE INDEX IF NOT EXISTS idx_articles_video_id 
ON articles(video_id);

-- Step 3: Update the move_approved_preview_to_generation function 
-- to use only generation_article_id
CREATE OR REPLACE FUNCTION public.move_approved_preview_to_generation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $function$
DECLARE
  article_id_var UUID;
  customer_id_var UUID;
  existing_article_id UUID;
BEGIN
  -- Only trigger when status changes to 'approved'
  IF NEW.status = 'approved' AND OLD.status != 'approved' THEN
    -- Get customer ID using the user_id from the preview
    SELECT id INTO customer_id_var FROM customers WHERE user_id = NEW.user_id LIMIT 1;
    
    -- Check if customer was found
    IF customer_id_var IS NULL THEN
      RAISE EXCEPTION 'No customer found for user_id: %', NEW.user_id;
      RETURN NEW;
    END IF;
    
    -- Check if article already exists for this video_id and customer
    SELECT id INTO existing_article_id 
    FROM articles 
    WHERE video_id = NEW.video_id 
      AND customer_id = customer_id_var 
    LIMIT 1;
    
    IF existing_article_id IS NOT NULL THEN
      -- Use existing article
      article_id_var := existing_article_id;
      
      -- Update existing article to queued_for_generation stage
      UPDATE articles 
      SET workflow_stage = 'queued_for_generation',
          queued_for_generation_at = now(),
          status = 'queued'
      WHERE id = article_id_var;
      
      RAISE NOTICE 'Updated existing article % for preview %', article_id_var, NEW.id;
    ELSE
      -- Create a new article record
      INSERT INTO articles (
        customer_id,
        title,
        video_id,
        channel_name,
        workflow_stage,
        queued_for_generation_at,
        status
      ) VALUES (
        customer_id_var,
        NEW.suggested_title,
        NEW.video_id,
        NEW.channel_name,
        'queued_for_generation',
        now(),
        'queued'
      ) RETURNING id INTO article_id_var;
      
      RAISE NOTICE 'Created new article % for preview %', article_id_var, NEW.id;
    END IF;
    
    -- Link the preview to the article using generation_article_id
    NEW.generation_article_id := article_id_var;
    NEW.moved_to_generation_at := now();
    
    RETURN NEW;
  END IF;
  
  RETURN NEW;
END;
$function$;

-- Step 4: Create clear data consistency check function
CREATE OR REPLACE FUNCTION public.validate_article_preview_consistency()
RETURNS TABLE(
  preview_id UUID,
  article_id UUID,
  video_id_match BOOLEAN,
  channel_match BOOLEAN,
  status_issue TEXT
) 
LANGUAGE plpgsql
AS $function$
BEGIN
  RETURN QUERY
  SELECT 
    ap.id as preview_id,
    ap.generation_article_id as article_id,
    (ap.video_id = a.video_id) as video_id_match,
    (ap.channel_name = a.channel_name) as channel_match,
    CASE 
      WHEN ap.status = 'approved' AND a.workflow_stage NOT IN ('queued_for_generation', 'awaiting_final_approval', 'awaiting_banner_approval', 'generating_banner', 'publishing', 'published')
      THEN 'Approved preview but article not in correct workflow stage'
      WHEN ap.status = 'pending' AND ap.generation_article_id IS NOT NULL
      THEN 'Pending preview should not have article link'
      ELSE 'OK'
    END as status_issue
  FROM article_previews ap
  LEFT JOIN articles a ON ap.generation_article_id = a.id
  WHERE ap.generation_article_id IS NOT NULL;
END;
$function$;