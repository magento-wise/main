-- Create a simplified version of the approval function for testing
-- This version doesn't use the audit table to isolate the issue

CREATE OR REPLACE FUNCTION public.approve_preview_simple(
  p_preview_id uuid,
  p_user_id uuid
)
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
  -- Get the preview record with security check
  SELECT * INTO preview_record
  FROM article_previews 
  WHERE id = p_preview_id 
    AND user_id = p_user_id;

  -- Check if preview exists
  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Preview not found or access denied'
    );
  END IF;
  
  -- Check if preview is in pending status
  IF preview_record.status != 'pending' THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Preview is not in pending status (current: ' || preview_record.status || ')'
    );
  END IF;

  -- Update the preview to approved status
  UPDATE article_previews 
  SET 
    status = 'approved',
    approved_at = NOW()
  WHERE id = p_preview_id;

  -- Create article record with explicit user_id from preview
  INSERT INTO articles (
    user_id,
    preview_id,
    title,
    video_id,
    workflow_stage,
    status,
    queued_for_generation_at
  ) VALUES (
    p_user_id,
    p_preview_id,
    preview_record.suggested_title,
    preview_record.video_id,
    'queued_for_generation',
    'pending',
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
    'status', 'approved',
    'message', 'Preview approved successfully'
  );

  RETURN result_data;

EXCEPTION 
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Approval failed: % (SQLSTATE: %)', SQLERRM, SQLSTATE;
END;
$$; 