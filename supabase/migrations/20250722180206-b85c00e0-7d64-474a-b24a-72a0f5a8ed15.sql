-- Create a more robust approval function with better error handling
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
  current_user_id UUID;
BEGIN
  -- Get current user
  current_user_id := auth.uid();
  
  -- Check if user is authenticated
  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'User not authenticated';
  END IF;

  -- Get the preview record with detailed checking
  SELECT * INTO preview_record
  FROM article_previews 
  WHERE id = preview_id;

  -- Check if preview exists at all
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Preview with id % not found', preview_id;
  END IF;
  
  -- Check if preview belongs to current user
  IF preview_record.user_id != current_user_id THEN
    RAISE EXCEPTION 'Access denied: preview belongs to different user';
  END IF;
  
  -- Check if preview is in pending status
  IF preview_record.status != 'pending' THEN
    RAISE EXCEPTION 'Preview is not in pending status (current: %)', preview_record.status;
  END IF;

  -- Get customer record
  SELECT * INTO customer_record
  FROM customers 
  WHERE id = preview_record.customer_id;

  -- Check if customer exists
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Customer with id % not found', preview_record.customer_id;
  END IF;
  
  -- Verify customer ownership
  IF customer_record.user_id != current_user_id THEN
    RAISE EXCEPTION 'Access denied: customer belongs to different user';
  END IF;

  -- Update the preview to approved status
  UPDATE article_previews 
  SET 
    status = 'approved',
    approved_at = NOW()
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
    'status', 'approved',
    'user_id', current_user_id,
    'customer_id', preview_record.customer_id
  );

  RETURN result_data;

EXCEPTION 
  WHEN OTHERS THEN
    -- Log the actual error for debugging
    RAISE EXCEPTION 'Approval failed: % (SQLSTATE: %)', SQLERRM, SQLSTATE;
END;
$$;