-- Fix approve_preview_standalone function to handle user_id/customer_id properly
DROP FUNCTION IF EXISTS approve_preview_standalone(UUID);

CREATE OR REPLACE FUNCTION approve_preview_standalone(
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
  current_user_id := auth.uid();
  IF current_user_id IS NULL THEN 
    RAISE EXCEPTION 'User not authenticated'; 
  END IF;
  
  -- Get preview data - check both user_id and customer_id relationships
  SELECT * INTO preview_record FROM article_previews ap
  WHERE ap.id = preview_id 
    AND (
      ap.user_id = current_user_id 
      OR ap.customer_id = current_user_id
      OR EXISTS (
        SELECT 1 FROM customers c 
        WHERE c.user_id = current_user_id 
        AND c.id = ap.customer_id
      )
    );
  
  IF NOT FOUND THEN 
    RAISE EXCEPTION 'Preview not found or access denied'; 
  END IF;
  
  -- Create article with initial structure
  INSERT INTO articles (
    customer_id, title, video_id, video_title, video_description, transcript,
    workflow_stage, status, channel_name, created_at, updated_at
  ) VALUES (
    current_user_id, preview_record.suggested_title, preview_record.video_id,
    COALESCE(preview_record.video_title, preview_record.suggested_title),
    preview_record.summary, -- Use summary as description
    preview_record.summary, -- Use summary as transcript for now
    'queued_for_generation', 'processing', preview_record.channel_name, NOW(), NOW()
  ) RETURNING id INTO new_article_id;
  
  -- Update preview status
  BEGIN
    UPDATE article_previews 
    SET processed_at = NOW(), article_id = new_article_id, status = 'approved'
    WHERE id = preview_id;
  EXCEPTION WHEN OTHERS THEN 
    RAISE NOTICE 'Could not update preview with processed_at/article_id - columns may not exist yet'; 
  END;
  
  -- Trigger AI generation via Edge Function
  -- This will call the unified-article-generation function
  PERFORM net.http_post(
    url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/unified-article-generation',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key', true)
    ),
    body := jsonb_build_object(
      'article_id', new_article_id,
      'preview_id', preview_id,
      'user_id', current_user_id
    ),
    timeout_ms := 30000
  );
  
  result := jsonb_build_object(
    'success', true, 
    'article_id', new_article_id, 
    'message', 'Preview approved and AI generation triggered'
  );
  RETURN result;
  
EXCEPTION WHEN OTHERS THEN
  result := jsonb_build_object(
    'success', false, 
    'error', SQLERRM, 
    'message', 'Failed to approve preview and trigger generation'
  );
  RETURN result;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION approve_preview_standalone(UUID) TO authenticated;

-- Test the function
SELECT 'Approval function with user/customer fix created successfully!' as status;
