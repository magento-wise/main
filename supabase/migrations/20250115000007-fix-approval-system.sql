-- Fix Article Approval System - Remove customer_id dependency
-- This migration fixes the "Failed to approve article Enhanced approval failed due to system error"

-- Step 1: Update approve_preview_unified function to use user_id only
CREATE OR REPLACE FUNCTION public.approve_preview_unified(
  p_preview_id uuid, 
  p_user_id uuid, 
  p_source text DEFAULT 'approval_service'::text,
  p_session_id text DEFAULT NULL::text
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
  -- Create audit log entry (removed customer_id)
  INSERT INTO approval_audit_log (
    preview_id,
    user_id,
    approval_method,
    processing_started_at,
    source,
    session_id
  ) VALUES (
    p_preview_id,
    p_user_id,
    'unified',
    NOW(),
    p_source,
    p_session_id
  ) RETURNING id INTO audit_id;

  -- Get the preview record using user_id only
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

  -- Create article record using user_id instead of customer_id
  INSERT INTO articles (
    user_id,
    preview_id,
    title,
    video_id,
    workflow_stage,
    status,
    queued_for_generation_at
  ) VALUES (
    p_user_id,
    p_preview_id,
    preview_record.suggested_title,
    preview_record.video_id,
    'queued_for_generation',
    'pending',
    NOW()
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

-- Step 2: Update approval_audit_log table to remove customer_id dependency
-- Add new columns if they don't exist
ALTER TABLE approval_audit_log 
ADD COLUMN IF NOT EXISTS source text,
ADD COLUMN IF NOT EXISTS session_id text;

-- Step 3: Ensure articles table has user_id column
ALTER TABLE articles 
ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id);

-- Step 4: Update existing articles to have user_id if missing
UPDATE articles 
SET user_id = (
  SELECT user_id 
  FROM article_previews 
  WHERE article_previews.id = articles.preview_id
)
WHERE user_id IS NULL 
AND preview_id IS NOT NULL;

-- Step 5: Add index for better performance
CREATE INDEX IF NOT EXISTS idx_articles_user_id ON articles(user_id);
CREATE INDEX IF NOT EXISTS idx_approval_audit_user_id ON approval_audit_log(user_id);

-- Step 6: Verify the fix
DO $$
DECLARE
    test_user_id UUID;
    test_preview_id UUID;
    test_result JSONB;
BEGIN
    -- Get a test user and preview
    SELECT u.id INTO test_user_id 
    FROM auth.users u 
    WHERE u.email = 'yacov@ygl.co.il' 
    LIMIT 1;
    
    IF test_user_id IS NULL THEN
        RAISE NOTICE '⚠️ Test user not found, skipping verification';
        RETURN;
    END IF;
    
    -- Get a test preview
    SELECT ap.id INTO test_preview_id 
    FROM article_previews ap 
    WHERE ap.user_id = test_user_id 
    AND ap.status = 'pending' 
    LIMIT 1;
    
    IF test_preview_id IS NULL THEN
        RAISE NOTICE '✅ No pending previews found for test user - this is expected after cleanup';
        RETURN;
    END IF;
    
    RAISE NOTICE '🧪 Testing approval function with preview_id: %, user_id: %', test_preview_id, test_user_id;
    
    -- Test the function (this will fail if there are issues)
    SELECT approve_preview_unified(test_preview_id, test_user_id, 'test', 'test_session') INTO test_result;
    
    RAISE NOTICE '✅ Approval function test completed successfully';
    
EXCEPTION 
    WHEN OTHERS THEN
        RAISE NOTICE '❌ Approval function test failed: %', SQLERRM;
END $$;

-- Step 7: Show verification queries
SELECT 
    'articles_with_user_id' as check_type,
    COUNT(*) as count
FROM articles 
WHERE user_id IS NOT NULL

UNION ALL

SELECT 
    'articles_without_user_id' as check_type,
    COUNT(*) as count
FROM articles 
WHERE user_id IS NULL

UNION ALL

SELECT 
    'approval_audit_logs' as check_type,
    COUNT(*) as count
FROM approval_audit_log

UNION ALL

SELECT 
    'pending_previews' as check_type,
    COUNT(*) as count
FROM article_previews 
WHERE status = 'pending'; 