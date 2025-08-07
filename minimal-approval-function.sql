-- Minimal approval function that only uses guaranteed columns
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
  
  -- Create article with ONLY the most basic columns
  INSERT INTO articles (
    user_id,
    title,
    workflow_stage,
    status,
    created_at,
    updated_at
  ) VALUES (
    current_user_id,
    preview_record.suggested_title,
    'awaiting_final_approval',
    'ready_for_review',
    NOW(),
    NOW()
  ) RETURNING id INTO new_article_id;
  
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

SELECT 'Minimal approval function created successfully!' as status;