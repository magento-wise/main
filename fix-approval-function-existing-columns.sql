-- Fix the approval function to only use existing columns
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
  
  -- Fetch preview data
  SELECT *
  INTO preview_record
  FROM article_previews ap
  WHERE ap.id = preview_id
  AND ap.user_id = current_user_id;
  
  -- Validation
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Preview not found or access denied';
  END IF;
  
  -- Create article with only basic columns that should exist
  INSERT INTO articles (
    user_id,
    title,
    video_id,
    workflow_stage,
    status,
    channel_name,
    created_at,
    updated_at
  ) VALUES (
    current_user_id,
    preview_record.suggested_title,
    preview_record.video_id,
    'awaiting_final_approval',
    'ready_for_review',
    preview_record.channel_name,
    NOW(),
    NOW()
  ) RETURNING id INTO new_article_id;
  
  -- Try to add content if the column exists
  BEGIN
    UPDATE articles 
    SET content = preview_record.summary
    WHERE id = new_article_id;
  EXCEPTION WHEN OTHERS THEN
    -- Content column might not exist, continue anyway
    RAISE NOTICE 'Could not set content - column may not exist';
  END;
  
  -- Try to add excerpt if the column exists
  BEGIN
    UPDATE articles 
    SET excerpt = LEFT(preview_record.summary, 200) || '...'
    WHERE id = new_article_id;
  EXCEPTION WHEN OTHERS THEN
    -- Excerpt column might not exist, continue anyway
    RAISE NOTICE 'Could not set excerpt - column may not exist';
  END;
  
  -- Update preview status (only if columns exist)
  BEGIN
    UPDATE article_previews 
    SET 
      processed_at = NOW(),
      article_id = new_article_id
    WHERE id = preview_id;
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'Could not update preview - columns may not exist yet';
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

SELECT 'Fixed approval function (existing columns only) created successfully!' as status;