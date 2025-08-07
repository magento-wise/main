-- PHASE 2: NEW CLEAN APPROVAL SYSTEM
-- Run this AFTER running complete-system-rebuild-cleanup.sql

CREATE OR REPLACE FUNCTION approve_and_generate_article(
  preview_id UUID
) RETURNS JSON 
LANGUAGE plpgsql 
SECURITY DEFINER 
AS $$
DECLARE
  current_user_id UUID;
  preview_record RECORD;
  new_article_id UUID;
  result JSON;
BEGIN
  -- Get current user
  current_user_id := auth.uid();
  
  -- Validation
  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'User not authenticated';
  END IF;
  
  -- Fetch preview with video data
  SELECT 
    ap.*,
    v.transcript,
    v.title as video_title,
    v.description as video_description
  INTO preview_record
  FROM article_previews ap
  LEFT JOIN videos v ON v.id = ap.video_id
  WHERE ap.id = preview_id
  AND ap.user_id = current_user_id;
  
  -- Validation
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Preview not found or access denied';
  END IF;
  
  -- Create article directly in "Awaiting Final Approval" stage
  INSERT INTO articles (
    user_id,
    title,
    video_id,
    video_title,
    video_description,
    transcript,
    workflow_stage,
    status,
    channel_name,
    created_at,
    updated_at
  ) VALUES (
    current_user_id,
    preview_record.suggested_title,
    preview_record.video_id,
    COALESCE(preview_record.video_title, preview_record.suggested_title),
    preview_record.video_description,
    preview_record.transcript,
    'awaiting_final_approval',
    'ready_for_review',
    preview_record.channel_name,
    NOW(),
    NOW()
  ) RETURNING id INTO new_article_id;
  
  -- Update preview status
  UPDATE article_previews 
  SET 
    processed_at = NOW(),
    article_id = new_article_id
  WHERE id = preview_id;
  
  -- Return success
  result := json_build_object(
    'success', true,
    'article_id', new_article_id,
    'message', 'Article created successfully'
  );
  
  RETURN result;
  
EXCEPTION 
  WHEN OTHERS THEN
    result := json_build_object(
      'success', false,
      'error', SQLERRM,
      'message', 'Failed to create article'
    );
    RETURN result;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION approve_and_generate_article(UUID) TO authenticated;

SELECT 'New clean approval function created successfully!' as status;