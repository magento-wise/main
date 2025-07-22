-- Replace the on_article_preview_approved trigger with a direct insert
DROP TRIGGER IF EXISTS on_article_preview_approved ON article_previews;

-- Create a more specialized version that bypasses move_approved_preview_to_generation
CREATE FUNCTION public.manual_approve_preview(preview_id uuid)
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
  -- Get current user
  DECLARE current_user_id UUID := auth.uid();
  
  -- Check if user is authenticated
  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'User not authenticated';
  END IF;

  -- Get the preview record with detailed checking
  BEGIN
    SELECT * INTO preview_record
    FROM article_previews 
    WHERE id = preview_id;
  EXCEPTION WHEN OTHERS THEN
    RAISE EXCEPTION 'Error selecting from article_previews: %', SQLERRM;
  END;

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
  BEGIN
    SELECT * INTO customer_record
    FROM customers 
    WHERE id = preview_record.customer_id;
  EXCEPTION WHEN OTHERS THEN
    RAISE EXCEPTION 'Error selecting from customers: %', SQLERRM;
  END;

  -- Check if customer exists
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Customer with id % not found', preview_record.customer_id;
  END IF;
  
  -- Verify customer ownership
  IF customer_record.user_id != current_user_id THEN
    RAISE EXCEPTION 'Access denied: customer belongs to different user';
  END IF;

  -- Try to update the preview
  BEGIN
    UPDATE article_previews 
    SET 
      status = 'approved',
      approved_at = NOW()
    WHERE id = preview_id;
  EXCEPTION WHEN OTHERS THEN
    RAISE EXCEPTION 'Error updating article_previews: %', SQLERRM;
  END;

  -- Try to create article record
  BEGIN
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
  EXCEPTION WHEN OTHERS THEN
    RAISE EXCEPTION 'Error inserting into articles: %', SQLERRM;
  END;

  -- Try to update the preview link
  BEGIN
    UPDATE article_previews 
    SET generation_article_id = new_article_id,
        moved_to_generation_at = NOW()
    WHERE id = preview_id;
  EXCEPTION WHEN OTHERS THEN
    RAISE EXCEPTION 'Error updating article_previews with generation_article_id: %', SQLERRM;
  END;

  result_data := jsonb_build_object(
    'success', true,
    'preview_id', preview_id,
    'article_id', new_article_id,
    'status', 'approved'
  );

  RETURN result_data;
END;
$$;