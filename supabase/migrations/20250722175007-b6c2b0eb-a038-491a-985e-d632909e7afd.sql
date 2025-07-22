-- Fix the approve_preview_safely function with proper search_path
DROP FUNCTION IF EXISTS public.approve_preview_safely(uuid);

CREATE OR REPLACE FUNCTION public.approve_preview_safely(preview_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  preview_record RECORD;
  customer_record RECORD;
  new_article_id UUID;
  result_data JSONB;
BEGIN
  -- Get the preview record
  SELECT * INTO preview_record
  FROM article_previews 
  WHERE id = preview_id
  AND status = 'pending'
  AND user_id = auth.uid();

  -- Check if preview was found and belongs to current user
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Preview not found or already processed';
  END IF;

  -- Get customer record to validate access
  SELECT * INTO customer_record
  FROM customers 
  WHERE id = preview_record.customer_id
  AND user_id = auth.uid();

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Access denied: invalid customer';
  END IF;

  -- Update the preview to approved status
  UPDATE article_previews 
  SET 
    status = 'approved',
    approved_at = NOW(),
    updated_at = NOW()
  WHERE id = preview_id;

  -- Create article record in generation queue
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
    preview_id,
    preview_record.suggested_title,
    preview_record.video_id,
    'queued_for_generation',
    'generating',
    NOW()
  ) RETURNING id INTO new_article_id;

  -- Update the preview with the article link
  UPDATE article_previews 
  SET generation_article_id = new_article_id,
      moved_to_generation_at = NOW()
  WHERE id = preview_id;

  result_data := jsonb_build_object(
    'success', true,
    'preview_id', preview_id,
    'article_id', new_article_id,
    'status', 'approved'
  );

  RETURN result_data;
END;
$$;