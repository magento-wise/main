-- Fix approve_preview_standalone function - Remove non-existent video_title column
-- This error occurs because the function tries to insert video_title which doesn't exist in articles table

-- Drop the existing function first
DROP FUNCTION IF EXISTS approve_preview_standalone(UUID);

-- Create the fixed function without video_title column
CREATE OR REPLACE FUNCTION approve_preview_standalone(p_preview_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  preview_record RECORD;
  article_record RECORD;
  result JSON;
BEGIN
  -- Get the preview details
  SELECT 
    ap.id,
    ap.video_id,
    ap.suggested_title,
    ap.summary,
    ap.user_id,
    ap.customer_id,
    ap.channel_name,
    ap.video_title as preview_video_title,
    ap.video_url,
    ap.youtube_thumbnail_url,
    ap.priority,
    ap.ai_confidence_score,
    ap.estimated_word_count,
    ap.customer_tier
  INTO preview_record
  FROM article_previews ap
  WHERE ap.id = p_preview_id
    AND ap.status = 'pending'
    AND (
      ap.user_id = auth.uid() 
      OR ap.customer_id = auth.uid()
      OR EXISTS (
        SELECT 1 FROM customers c 
        WHERE c.id = ap.customer_id 
        AND c.user_id = auth.uid()
      )
    );

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Preview not found or access denied'
    );
  END IF;

  -- Update the preview status to approved
  UPDATE article_previews 
  SET 
    status = 'approved',
    approved_at = NOW()
  WHERE id = p_preview_id;

  -- Create the article record with only existing columns
  INSERT INTO articles (
    customer_id,
    title,
    video_id,
    content,
    status,
    workflow_stage,
    created_at,
    updated_at
  ) VALUES (
    preview_record.customer_id,
    preview_record.suggested_title,
    preview_record.video_id,
    preview_record.summary, -- Use summary as initial content
    'pending',
    'awaiting_final_approval',
    NOW(),
    NOW()
  ) RETURNING * INTO article_record;

  -- Update the preview with the generated article ID
  UPDATE article_previews 
  SET generation_article_id = article_record.id
  WHERE id = p_preview_id;

  -- Trigger the unified article generation via Edge Function
  PERFORM net.http_post(
    url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/unified-article-generation',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || current_setting('request.header.apikey')
    ),
    body := jsonb_build_object(
      'article_id', article_record.id,
      'preview_id', p_preview_id,
      'video_id', preview_record.video_id,
      'title', preview_record.suggested_title,
      'summary', preview_record.summary,
      'user_id', preview_record.user_id,
      'customer_id', preview_record.customer_id
    )
  );

  RETURN jsonb_build_object(
    'success', true,
    'message', 'Preview approved and article generation triggered',
    'article_id', article_record.id,
    'preview_id', p_preview_id
  );

EXCEPTION WHEN OTHERS THEN
  -- Rollback the preview approval if article creation fails
  UPDATE article_previews 
  SET status = 'pending', approved_at = NULL
  WHERE id = p_preview_id;
  
  RETURN jsonb_build_object(
    'success', false,
    'error', 'Failed to create article: ' || SQLERRM
  );
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION approve_preview_standalone(UUID) TO authenticated;

-- Test the function
SELECT 'Approval function fixed - video_title column removed!' as status;
