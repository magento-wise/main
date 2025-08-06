-- Fix the approve_preview_safely function to work with standardized user_id
-- The system now uses user_id directly (auth user ID) instead of customer IDs

CREATE OR REPLACE FUNCTION public.approve_preview_safely(preview_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  preview_record RECORD;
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

  -- Get the preview record
  SELECT * INTO preview_record
  FROM article_previews 
  WHERE id = preview_id
  AND user_id = current_user_id;

  -- Check if preview exists and belongs to current user
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Preview with id % not found or access denied', preview_id;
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
  WHERE id = preview_id;

  -- Create article record in generation queue
  INSERT INTO articles (
    user_id,
    preview_id,
    title,
    video_id,
    workflow_stage,
    status,
    queued_for_generation_at
  ) VALUES (
    current_user_id, -- Use current user ID directly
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

EXCEPTION 
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Approval failed: % (SQLSTATE: %)', SQLERRM, SQLSTATE;
END;
$$; 