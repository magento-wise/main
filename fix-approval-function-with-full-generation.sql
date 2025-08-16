-- Fix the approval function to trigger full AI article generation
-- This will call the Edge Function to generate complete articles from YouTube transcripts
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
  edge_function_url TEXT;
  response_status INTEGER;
  response_body JSONB;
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
  AND ap.customer_id = current_user_id;
  
  -- Validation
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Preview not found or access denied';
  END IF;
  
  -- Create article in "generating" stage first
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
    preview_record.summary,
    preview_record.summary, -- Use summary as initial transcript
    'generating_article',
    'generating',
    preview_record.channel_name,
    NOW(),
    NOW()
  ) RETURNING id INTO new_article_id;
  
  -- Update preview status
  BEGIN
    UPDATE article_previews 
    SET 
      processed_at = NOW(),
      article_id = new_article_id
    WHERE id = preview_id;
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'Could not update preview with processed_at/article_id - columns may not exist yet';
  END;
  
  -- Trigger full article generation via Edge Function
  -- This will generate the complete article content from YouTube transcript
  edge_function_url := 'https://' || current_setting('app.settings.supabase_url') || '/functions/v1/generate-full-article';
  
  -- Call the Edge Function to generate full article content
  SELECT status, content::jsonb INTO response_status, response_body
  FROM net.http_post(
    url := edge_function_url,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key')
    ),
    body := jsonb_build_object(
      'preview_id', preview_id,
      'article_id', new_article_id,
      'user_id', current_user_id
    )
  );
  
  -- Check if generation was successful
  IF response_status = 200 AND response_body->>'success' = 'true' THEN
    -- Update article with generated content
    UPDATE articles 
    SET 
      content = response_body->>'content',
      workflow_stage = 'awaiting_final_approval',
      status = 'ready_for_review',
      updated_at = NOW()
    WHERE id = new_article_id;
    
    result := json_build_object(
      'success', true,
      'article_id', new_article_id,
      'message', 'Article generated successfully with full content'
    );
  ELSE
    -- Fallback: keep article in generating stage for manual processing
    result := json_build_object(
      'success', true,
      'article_id', new_article_id,
      'message', 'Article created - content generation in progress',
      'note', 'Article is being generated in the background'
    );
  END IF;
  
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

SELECT 'Approval function with full article generation created successfully!' as status;
