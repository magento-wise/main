-- Create unified approval function to replace all existing approval paths
-- This function provides a single, consistent way to approve previews

CREATE OR REPLACE FUNCTION public.approve_preview_unified(
  p_preview_id uuid,
  p_customer_id uuid,
  p_user_id uuid,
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
    customer_id,
    user_id,
    approval_method,
    processing_started_at,
    priority
  ) VALUES (
    p_preview_id,
    p_customer_id,
    p_user_id,
    'unified',
    NOW(),
    p_priority
  ) RETURNING id INTO audit_id;

  -- Get the preview record with security check
  SELECT * INTO preview_record
  FROM article_previews 
  WHERE id = p_preview_id 
    AND customer_id = p_customer_id;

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

  -- Create article record with explicit customer_id from preview
  INSERT INTO articles (
    customer_id,
    preview_id,
    title,
    video_id,
    workflow_stage,
    status,
    queued_for_generation_at,
    priority
  ) VALUES (
    p_customer_id,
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

-- Create approval audit table if it doesn't exist
CREATE TABLE IF NOT EXISTS approval_audit_log (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  preview_id UUID REFERENCES article_previews(id) ON DELETE CASCADE,
  article_id UUID REFERENCES articles(id) ON DELETE CASCADE,
  customer_id UUID,
  user_id UUID,
  approval_method TEXT DEFAULT 'unified',
  processing_started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  processing_completed_at TIMESTAMP WITH TIME ZONE,
  processing_time_ms NUMERIC,
  priority TEXT DEFAULT 'normal',
  success BOOLEAN DEFAULT false,
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_approval_audit_preview_id ON approval_audit_log(preview_id);
CREATE INDEX IF NOT EXISTS idx_approval_audit_customer_id ON approval_audit_log(customer_id);
CREATE INDEX IF NOT EXISTS idx_approval_audit_created_at ON approval_audit_log(created_at);
CREATE INDEX IF NOT EXISTS idx_approval_audit_success ON approval_audit_log(success);

-- Add processing lock columns to article_previews if they don't exist
ALTER TABLE article_previews 
ADD COLUMN IF NOT EXISTS processing_lock_id UUID,
ADD COLUMN IF NOT EXISTS processing_started_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS last_processing_error TEXT;

-- Create index for processing lock
CREATE INDEX IF NOT EXISTS idx_article_previews_processing_lock ON article_previews(processing_lock_id); 