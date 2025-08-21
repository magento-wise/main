-- Simple approval function that works with existing tables
-- Uses summary as transcript since youtube_transcripts table doesn't exist
-- Run this in your Supabase SQL Editor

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
  
  -- Fetch preview with video data from videos table
  SELECT 
    ap.*,
    v.title as video_title,
    v.description as video_description
  INTO preview_record
  FROM article_previews ap
  LEFT JOIN videos v ON v.video_id = ap.video_id
  WHERE ap.id = preview_id
  AND ap.customer_id = current_user_id;
  
  -- Validation
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Preview not found or access denied';
  END IF;
  
  -- Create article directly in "Awaiting Final Approval" stage
  INSERT INTO articles (
    customer_id,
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
    COALESCE(preview_record.video_description, preview_record.summary),
    preview_record.summary, -- Use summary as transcript for now
    'awaiting_final_approval',
    'ready_for_review',
    preview_record.channel_name,
    NOW(),
    NOW()
  ) RETURNING id INTO new_article_id;
  
  -- Update preview status (only if columns exist)
  BEGIN
    -- Try to update with new columns
    UPDATE article_previews 
    SET 
      processed_at = NOW(),
      article_id = new_article_id
    WHERE id = preview_id;
  EXCEPTION WHEN OTHERS THEN
    -- If columns don't exist, just log that we processed it
    RAISE NOTICE 'Could not update preview with processed_at/article_id - columns may not exist yet';
  END;
  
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

SELECT 'Simple approval function created successfully!' as status;
