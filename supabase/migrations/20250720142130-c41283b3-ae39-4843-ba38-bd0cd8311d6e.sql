-- EMERGENCY DATA LINKING REPAIR
-- Fix broken relationships between article_previews and articles

-- Step 1: Link articles to previews using multiple matching criteria
UPDATE article_previews 
SET generation_article_id = (
  SELECT a.id 
  FROM articles a 
  INNER JOIN customers c ON a.customer_id = c.id
  WHERE c.user_id = article_previews.user_id
    AND (
      a.video_id = article_previews.video_id 
      OR a.title ILIKE '%' || SUBSTRING(article_previews.suggested_title FROM 1 FOR 30) || '%'
      OR article_previews.suggested_title ILIKE '%' || SUBSTRING(a.title FROM 1 FOR 30) || '%'
    )
  ORDER BY a.created_at DESC
  LIMIT 1
)
WHERE generation_article_id IS NULL 
  AND EXISTS (
    SELECT 1 FROM articles a 
    INNER JOIN customers c ON a.customer_id = c.id
    WHERE c.user_id = article_previews.user_id
  );

-- Step 2: Update preview status for successfully linked articles
UPDATE article_previews 
SET status = 'approved',
    approved_at = NOW(),
    moved_to_generation_at = NOW()
WHERE generation_article_id IS NOT NULL 
  AND status = 'pending';

-- Step 3: Create improved linking function for future approvals
CREATE OR REPLACE FUNCTION move_approved_preview_to_generation()
RETURNS TRIGGER AS $$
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
    END IF;
    
    -- Check if article already exists for this preview
    IF NEW.generation_article_id IS NOT NULL THEN
      -- Article already linked, just update its status
      UPDATE articles 
      SET workflow_stage = 'queued_for_generation',
          queued_for_generation_at = now(),
          status = 'queued'
      WHERE id = NEW.generation_article_id;
      
      RAISE NOTICE 'Updated existing linked article % for preview %', NEW.generation_article_id, NEW.id;
      RETURN NEW;
    END IF;
    
    -- Check if article already exists for this video_id and customer
    SELECT id INTO existing_article_id 
    FROM articles 
    WHERE video_id = NEW.video_id 
      AND customer_id = customer_id_var 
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
$$ LANGUAGE plpgsql;

-- Step 4: Recreate the trigger
DROP TRIGGER IF EXISTS move_approved_preview_to_generation_trigger ON article_previews;
CREATE TRIGGER move_approved_preview_to_generation_trigger
    BEFORE UPDATE ON article_previews
    FOR EACH ROW
    EXECUTE FUNCTION move_approved_preview_to_generation();