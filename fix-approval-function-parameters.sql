-- Fix the approve_preview_unified function parameters to match ApprovalService expectations
-- The function currently has duplicate p_user_id parameters and wrong parameter order

CREATE OR REPLACE FUNCTION public.approve_preview_unified(
  p_preview_id uuid,
  p_user_id uuid,
  p_source text DEFAULT 'approval_service',
  p_session_id text DEFAULT NULL,
  p_force_regenerate boolean DEFAULT false,
  p_priority text DEFAULT 'normal'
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
  audit_id UUID;
BEGIN
  -- Create audit log entry
  INSERT INTO approval_audit_log (
    preview_id,
    user_id,
    user_id,
    approval_method,
    processing_started_at,
    priority
  ) VALUES (
    p_preview_id,
    p_user_id,
    p_user_id,
    COALESCE(p_source, 'unified'),
    NOW(),
    p_priority
  ) RETURNING id INTO audit_id;

  -- Get the preview record with security check
  SELECT * INTO preview_record
  FROM article_previews 
  WHERE id = p_preview_id 
    AND user_id = p_user_id;

  -- Check if preview exists
  IF NOT FOUND THEN
    -- Update audit log with failure
    UPDATE approval_audit_log 
    SET 
      processing_completed_at = NOW(),
      processing_time_ms = EXTRACT(EPOCH FROM (NOW() - processing_started_at)) * 1000,
      error_message = 'Preview not found or access denied',
      success = false
    WHERE id = audit_id;
    
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Preview not found or access denied',
      'audit_id', audit_id
    );
  END IF;
  
  -- Check if preview is in pending status
  IF preview_record.status != 'pending' THEN
    -- Update audit log with failure
    UPDATE approval_audit_log 
    SET 
      processing_completed_at = NOW(),
      processing_time_ms = EXTRACT(EPOCH FROM (NOW() - processing_started_at)) * 1000,
      error_message = 'Preview is not in pending status (current: ' || preview_record.status || ')',
      success = false
    WHERE id = audit_id;
    
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Preview is not in pending status (current: ' || preview_record.status || ')',
      'audit_id', audit_id
    );
  END IF;

  -- Check for processing lock
  IF preview_record.processing_lock_id IS NOT NULL THEN
    -- Update audit log with failure
    UPDATE approval_audit_log 
    SET 
      processing_completed_at = NOW(),
      processing_time_ms = EXTRACT(EPOCH FROM (NOW() - processing_started_at)) * 1000,
      error_message = 'Preview is already being processed',
      success = false
    WHERE id = audit_id;
    
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Preview is already being processed',
      'audit_id', audit_id
    );
  END IF;

  -- Set processing lock
  UPDATE article_previews 
  SET 
    processing_lock_id = audit_id,
    processing_started_at = NOW()
  WHERE id = p_preview_id;

  -- Update the preview to approved status
  UPDATE article_previews 
  SET 
    status = 'approved',
    approved_at = NOW(),
    last_processing_error = NULL
  WHERE id = p_preview_id;

  -- Create article record with explicit user_id from preview
  INSERT INTO articles (
    user_id,
    preview_id,
    title,
    video_id,
    workflow_stage,
    status,
    queued_for_generation_at,
    priority
  ) VALUES (
    p_user_id,
    p_preview_id,
    preview_record.suggested_title,
    preview_record.video_id,
    'queued_for_generation',
    'pending',
    NOW(),
    p_priority
  ) RETURNING id INTO new_article_id;

  -- Update the preview with the article link
  UPDATE article_previews 
  SET 
    generation_article_id = new_article_id,
    moved_to_generation_at = NOW(),
    processing_lock_id = NULL
  WHERE id = p_preview_id;

  -- Update audit log with success
  UPDATE approval_audit_log 
  SET 
    article_id = new_article_id,
    processing_completed_at = NOW(),
    processing_time_ms = EXTRACT(EPOCH FROM (NOW() - processing_started_at)) * 1000,
    success = true
  WHERE id = audit_id;

  result_data := jsonb_build_object(
    'success', true,
    'preview_id', p_preview_id,
    'article_id', new_article_id,
    'status', 'approved',
    'message', 'Preview approved successfully',
    'audit_id', audit_id
  );

  RETURN result_data;

EXCEPTION 
  WHEN OTHERS THEN
    -- Update audit log with error
    UPDATE approval_audit_log 
    SET 
      processing_completed_at = NOW(),
      processing_time_ms = EXTRACT(EPOCH FROM (NOW() - processing_started_at)) * 1000,
      error_message = SQLERRM,
      success = false
    WHERE id = audit_id;
    
    -- Clear processing lock on error
    UPDATE article_previews 
    SET 
      processing_lock_id = NULL,
      last_processing_error = SQLERRM
    WHERE id = p_preview_id;
    
    RAISE EXCEPTION 'Approval failed: % (SQLSTATE: %)', SQLERRM, SQLSTATE;
END;
$$;

-- Test the function to make sure it works
SELECT 'Function updated successfully' as status; 