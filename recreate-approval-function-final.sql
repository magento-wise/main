-- Recreate the approve_preview_standalone function with correct parameters
-- This function triggers full AI article generation

DROP FUNCTION IF EXISTS approve_preview_standalone(UUID, UUID);

CREATE OR REPLACE FUNCTION approve_preview_standalone(
  p_preview_id UUID,
  p_user_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_preview RECORD;
  v_article_id UUID;
  v_current_user_id UUID;
  v_result JSONB;
BEGIN
  -- Get current user ID (use parameter or auth.uid())
  v_current_user_id := COALESCE(p_user_id, auth.uid());
  
  -- Debug logging
  RAISE NOTICE 'approve_preview_standalone called with preview_id: %, user_id: %', p_preview_id, v_current_user_id;
  
  -- Check if preview exists and user has access
  SELECT * INTO v_preview
  FROM article_previews
  WHERE id = p_preview_id
    AND (
      user_id = v_current_user_id 
      OR customer_id = v_current_user_id
      OR EXISTS (
        SELECT 1 FROM customers 
        WHERE id = article_previews.customer_id 
        AND user_id = v_current_user_id
      )
    )
    AND status = 'pending';
  
  IF NOT FOUND THEN
    RAISE NOTICE 'Preview not found or access denied for preview_id: %, user_id: %', p_preview_id, v_current_user_id;
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Preview not found or access denied'
    );
  END IF;
  
  -- Check if preview is in pending status
  IF v_preview.status != 'pending' THEN
    RAISE NOTICE 'Preview is not in pending status: %', v_preview.status;
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Preview is not in pending status'
    );
  END IF;
  
  -- Create new article record
  INSERT INTO articles (
    customer_id,
    title,
    video_id,
    content,
    status,
    workflow_stage,
    created_at
  ) VALUES (
    v_preview.customer_id,
    v_preview.suggested_title,
    v_preview.video_id,
    v_preview.summary,
    'pending',
    'awaiting_final_approval',
    NOW()
  ) RETURNING id INTO v_article_id;
  
  -- Update preview status to approved
  UPDATE article_previews
  SET status = 'approved',
      approved_at = NOW(),
      generation_article_id = v_article_id
  WHERE id = p_preview_id;
  
  -- Trigger AI generation via Edge Function
  PERFORM net.http_post(
    url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/unified-article-generation',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || current_setting('request.header.apikey', true)
    ),
    body := jsonb_build_object(
      'article_id', v_article_id,
      'preview_id', p_preview_id,
      'user_id', v_current_user_id
    )
  );
  
  RAISE NOTICE 'Article created with ID: % and AI generation triggered', v_article_id;
  
  RETURN jsonb_build_object(
    'success', true,
    'article_id', v_article_id,
    'message', 'Preview approved and AI generation triggered'
  );
  
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE 'Error in approve_preview_standalone: %', SQLERRM;
    RETURN jsonb_build_object(
      'success', false,
      'error', SQLERRM
    );
END;
$$;
