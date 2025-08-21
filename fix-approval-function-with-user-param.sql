-- Fix approve_preview_standalone function to accept user_id as parameter
DROP FUNCTION IF EXISTS approve_preview_standalone(UUID);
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
  preview_record RECORD;
  article_record RECORD;
  current_user_id UUID;
  access_granted BOOLEAN := FALSE;
BEGIN
  -- Get current user ID - try parameter first, then auth context
  current_user_id := COALESCE(p_user_id, auth.uid());
  
  -- Debug logging
  RAISE NOTICE 'Debug: Current user ID: %, Preview ID: %', current_user_id, p_preview_id;
  
  -- If still no user ID, return error
  IF current_user_id IS NULL THEN
    RAISE NOTICE 'Debug: No user ID available';
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Authentication required',
      'debug_info', jsonb_build_object(
        'preview_id', p_preview_id,
        'provided_user_id', p_user_id,
        'auth_uid', auth.uid()
      )
    );
  END IF;
  
  -- First, check if the preview exists at all
  SELECT 
    ap.id, 
    ap.video_id, 
    ap.suggested_title, 
    ap.summary, 
    ap.user_id, 
    ap.customer_id,
    ap.channel_name,
    ap.video_url,
    ap.youtube_thumbnail_url,
    ap.priority,
    ap.ai_confidence_score,
    ap.estimated_word_count,
    ap.customer_tier,
    ap.status
  INTO preview_record
  FROM article_previews ap
  WHERE ap.id = p_preview_id;

  -- Check if preview exists
  IF NOT FOUND THEN
    RAISE NOTICE 'Debug: Preview not found with ID: %', p_preview_id;
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Preview not found',
      'debug_info', jsonb_build_object(
        'preview_id', p_preview_id,
        'current_user', current_user_id
      )
    );
  END IF;

  -- Debug logging
  RAISE NOTICE 'Debug: Preview found - Status: %, User ID: %, Customer ID: %', 
    preview_record.status, preview_record.user_id, preview_record.customer_id;

  -- Check if preview is in pending status
  IF preview_record.status != 'pending' THEN
    RAISE NOTICE 'Debug: Preview not in pending status: %', preview_record.status;
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Preview is not in pending status',
      'debug_info', jsonb_build_object(
        'preview_id', p_preview_id,
        'current_status', preview_record.status,
        'required_status', 'pending'
      )
    );
  END IF;

  -- Check access permissions - multiple ways to access
  -- 1. Direct user ownership
  IF preview_record.user_id = current_user_id THEN
    access_granted := TRUE;
    RAISE NOTICE 'Debug: Access granted via direct user ownership';
  END IF;

  -- 2. Direct customer ownership
  IF preview_record.customer_id = current_user_id THEN
    access_granted := TRUE;
    RAISE NOTICE 'Debug: Access granted via direct customer ownership';
  END IF;

  -- 3. Customer relationship (customer belongs to user)
  IF EXISTS (
    SELECT 1 FROM customers c 
    WHERE c.id = preview_record.customer_id 
    AND c.user_id = current_user_id
  ) THEN
    access_granted := TRUE;
    RAISE NOTICE 'Debug: Access granted via customer relationship';
  END IF;

  -- 4. User relationship (user belongs to customer)
  IF EXISTS (
    SELECT 1 FROM customers c 
    WHERE c.user_id = preview_record.user_id 
    AND c.id = current_user_id
  ) THEN
    access_granted := TRUE;
    RAISE NOTICE 'Debug: Access granted via user relationship';
  END IF;

  -- If no access granted, return error
  IF NOT access_granted THEN
    RAISE NOTICE 'Debug: Access denied for user % to preview %', current_user_id, p_preview_id;
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Access denied',
      'debug_info', jsonb_build_object(
        'preview_id', p_preview_id,
        'preview_user_id', preview_record.user_id,
        'preview_customer_id', preview_record.customer_id,
        'current_user_id', current_user_id
      )
    );
  END IF;

  -- Update the preview status to approved
  UPDATE article_previews 
  SET status = 'approved', approved_at = NOW()
  WHERE id = p_preview_id;

  -- Create the article record with ONLY columns that definitely exist
  INSERT INTO articles (
    customer_id,
    title,
    video_id,
    content,
    status,
    workflow_stage,
    created_at
  ) VALUES (
    COALESCE(preview_record.customer_id, preview_record.user_id),
    preview_record.suggested_title,
    preview_record.video_id,
    preview_record.summary,
    'draft',
    'queued_for_generation',
    NOW()
  ) RETURNING id INTO article_record;

  -- Update the preview with the generated article ID
  UPDATE article_previews 
  SET generation_article_id = article_record.id
  WHERE id = p_preview_id;

  -- Trigger the unified article generation via Edge Function
  PERFORM net.http_post(
    url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/unified-article-generation',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || current_setting('request.header.apikey', true)
    ),
    body := jsonb_build_object(
      'article_id', article_record.id,
      'preview_id', p_preview_id,
      'customer_id', COALESCE(preview_record.customer_id, preview_record.user_id),
      'user_id', preview_record.user_id,
      'video_id', preview_record.video_id,
      'title', preview_record.suggested_title,
      'summary', preview_record.summary,
      'channel_name', preview_record.channel_name,
      'video_url', preview_record.video_url,
      'youtube_thumbnail_url', preview_record.youtube_thumbnail_url,
      'priority', preview_record.priority,
      'ai_confidence_score', preview_record.ai_confidence_score,
      'estimated_word_count', preview_record.estimated_word_count,
      'customer_tier', preview_record.customer_tier
    )
  );

  RAISE NOTICE 'Debug: Successfully approved preview % and created article %', p_preview_id, article_record.id;

  RETURN jsonb_build_object(
    'success', true,
    'article_id', article_record.id,
    'message', 'Preview approved and AI generation triggered successfully',
    'debug_info', jsonb_build_object(
      'preview_id', p_preview_id,
      'article_id', article_record.id,
      'access_method', 'granted'
    )
  );

EXCEPTION
  WHEN OTHERS THEN
    -- Rollback the preview status if article creation fails
    UPDATE article_previews 
    SET status = 'pending', approved_at = NULL
    WHERE id = p_preview_id;
    
    RAISE NOTICE 'Debug: Error occurred: %', SQLERRM;
    
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Failed to create article: ' || SQLERRM,
      'debug_info', jsonb_build_object(
        'preview_id', p_preview_id,
        'error_details', SQLERRM
      )
    );
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION approve_preview_standalone(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION approve_preview_standalone(UUID) TO authenticated;

-- Verify the function was created
SELECT 
  'approve_preview_standalone function updated with user parameter support!' as status,
  proname as function_name,
  proargnames as parameter_names
FROM pg_proc 
WHERE proname = 'approve_preview_standalone';
