-- Remove the conflicting trigger that's causing concurrent modification errors
DROP TRIGGER IF EXISTS move_approved_preview_to_generation_trigger ON article_previews;

-- Create atomic approval function that handles everything in one transaction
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
    -- Use existing article
    article_id_var := existing_article_id;
    
    -- Update existing article status
    UPDATE articles 
    SET workflow_stage = 'queued_for_generation',
        queued_for_generation_at = NOW(),
        status = 'queued'
    WHERE id = article_id_var;
  ELSE
    -- Create new article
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
      preview_record.suggested_title,
      preview_record.video_id,
      preview_record.channel_name,
      'queued_for_generation',
      NOW(),
      'queued'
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