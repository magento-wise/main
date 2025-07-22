-- Fix the missing pipeline connection by updating approve_preview_safely function
-- to properly link preview_id to created articles

CREATE OR REPLACE FUNCTION approve_preview_safely(preview_id UUID)
RETURNS JSON AS $$
DECLARE
  result JSON;
  article_id_var UUID;
  customer_id_var UUID;
  preview_record RECORD;
  existing_article_id UUID;
BEGIN
  -- Get the preview record
  SELECT * INTO preview_record FROM article_previews WHERE id = preview_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Preview not found: %', preview_id;
  END IF;
  
  -- Get customer ID
  SELECT id INTO customer_id_var FROM customers WHERE user_id = preview_record.user_id;
  
  IF customer_id_var IS NULL THEN
    RAISE EXCEPTION 'Customer not found for user: %', preview_record.user_id;
  END IF;
  
  -- Check if article already exists for this video
  SELECT id INTO existing_article_id 
  FROM articles 
  WHERE video_id = preview_record.video_id 
    AND customer_id = customer_id_var 
  LIMIT 1;
  
  IF existing_article_id IS NOT NULL THEN
    -- Use existing article and link it properly
    article_id_var := existing_article_id;
    
    -- Update existing article with preview link and queue it for generation
    UPDATE articles 
    SET workflow_stage = 'queued_for_generation',
        queued_for_generation_at = NOW(),
        status = 'queued',
        preview_id = preview_id,  -- CRITICAL: Link the preview to the article
        title = preview_record.suggested_title,
        video_id = preview_record.video_id
    WHERE id = article_id_var;
  ELSE
    -- Create new article with preview_id properly linked
    INSERT INTO articles (
      customer_id,
      title,
      video_id,
      channel_name,
      workflow_stage,
      queued_for_generation_at,
      status,
      preview_id  -- CRITICAL: Link the preview to the article
    ) VALUES (
      customer_id_var,
      preview_record.suggested_title,
      preview_record.video_id,
      preview_record.channel_name,
      'queued_for_generation',
      NOW(),
      'queued',
      preview_id  -- CRITICAL: This was missing before!
    ) RETURNING id INTO article_id_var;
  END IF;
  
  -- Update preview in single atomic operation
  UPDATE article_previews 
  SET 
    status = 'approved',
    approved_at = NOW(),
    moved_to_generation_at = NOW(),
    generation_article_id = article_id_var
  WHERE id = preview_id;
  
  -- Return success result
  SELECT json_build_object(
    'id', preview_id,
    'status', 'approved',
    'article_id', article_id_var,
    'preview_title', preview_record.suggested_title
  ) INTO result;
  
  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Now fix all the existing articles that are stuck without preview_id
-- by finding their corresponding approved previews and linking them

UPDATE articles 
SET preview_id = ap.id
FROM article_previews ap 
WHERE articles.workflow_stage = 'queued_for_generation' 
  AND articles.preview_id IS NULL 
  AND articles.generation_article_id IS NULL
  AND ap.generation_article_id = articles.id
  AND ap.status = 'approved';

-- For articles that still don't have preview_id but have a video_id,
-- try to find matching approved previews by video_id
UPDATE articles 
SET preview_id = ap.id
FROM article_previews ap 
WHERE articles.workflow_stage = 'queued_for_generation' 
  AND articles.preview_id IS NULL 
  AND articles.video_id IS NOT NULL
  AND ap.video_id = articles.video_id
  AND ap.status = 'approved'
  AND ap.customer_id IN (SELECT id FROM customers WHERE user_id = (
    SELECT user_id FROM customers WHERE id = articles.customer_id
  ));

-- Update the article_previews table to point to their corresponding articles
UPDATE article_previews 
SET generation_article_id = a.id
FROM articles a
WHERE article_previews.status = 'approved'
  AND article_previews.generation_article_id IS NULL
  AND a.preview_id = article_previews.id;

-- Log how many articles we fixed
SELECT COUNT(*) as fixed_articles_count 
FROM articles 
WHERE workflow_stage = 'queued_for_generation' 
  AND preview_id IS NOT NULL 
  AND updated_at > NOW() - INTERVAL '5 minutes';