-- Fix ApprovalService and create missing function
-- This addresses the "trigger_article_generation_directly not found" error

-- Step 1: Create the missing trigger_article_generation_directly function
CREATE OR REPLACE FUNCTION trigger_article_generation_directly(p_article_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_result JSONB;
  v_article_exists BOOLEAN;
  v_user_id UUID;
  v_customer_id UUID;
BEGIN
  -- Check if article exists
  SELECT EXISTS(SELECT 1 FROM articles WHERE id = p_article_id) INTO v_article_exists;

  IF NOT v_article_exists THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Article not found',
      'article_id', p_article_id
    );
  END IF;

  -- Get user_id and customer_id from the article
  SELECT user_id, customer_id INTO v_user_id, v_customer_id
  FROM articles
  WHERE id = p_article_id;

  -- Update article status to trigger generation
  UPDATE articles
  SET
    status = 'generating',
    workflow_stage = 'generating_content'
  WHERE id = p_article_id;

  -- Create processing event with dual ID support
  INSERT INTO processing_events (
    article_id,
    user_id,
    customer_id,
    event_type,
    progress_percentage,
    created_at
  ) VALUES (
    p_article_id,
    v_user_id,
    v_customer_id,
    'direct_trigger_generation',
    30,
    NOW()
  );

  -- Return success
  RETURN jsonb_build_object(
    'success', true,
    'message', 'Article generation triggered directly',
    'article_id', p_article_id,
    'user_id', v_user_id,
    'customer_id', v_customer_id,
    'status', 'generating',
    'workflow_stage', 'generating_content'
  );

EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object(
    'success', false,
    'error', SQLERRM,
    'article_id', p_article_id
  );
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION trigger_article_generation_directly(UUID) TO authenticated;

-- Step 2: Create a dual ID version of the function
CREATE OR REPLACE FUNCTION trigger_article_generation_dual(
  p_article_id UUID,
  p_user_id UUID DEFAULT NULL,
  p_customer_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_result JSONB;
  v_article_exists BOOLEAN;
  v_effective_user_id UUID;
  v_effective_customer_id UUID;
BEGIN
  -- Check if article exists
  SELECT EXISTS(SELECT 1 FROM articles WHERE id = p_article_id) INTO v_article_exists;

  IF NOT v_article_exists THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Article not found',
      'article_id', p_article_id
    );
  END IF;

  -- Get effective IDs using dual ID system
  v_effective_user_id := get_effective_user_id(p_user_id, p_customer_id);
  v_effective_customer_id := get_effective_customer_id(p_customer_id, p_user_id);

  -- Update article status to trigger generation
  UPDATE articles
  SET
    status = 'generating',
    workflow_stage = 'generating_content',
    user_id = COALESCE(v_effective_user_id, user_id),
    customer_id = COALESCE(v_effective_customer_id, customer_id)
  WHERE id = p_article_id;

  -- Create processing event with dual ID support
  INSERT INTO processing_events (
    article_id,
    user_id,
    customer_id,
    event_type,
    progress_percentage,
    created_at
  ) VALUES (
    p_article_id,
    v_effective_user_id,
    v_effective_customer_id,
    'dual_trigger_generation',
    30,
    NOW()
  );

  -- Return success
  RETURN jsonb_build_object(
    'success', true,
    'message', 'Article generation triggered with dual ID support',
    'article_id', p_article_id,
    'user_id', v_effective_user_id,
    'customer_id', v_effective_customer_id,
    'status', 'generating',
    'workflow_stage', 'generating_content'
  );

EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object(
    'success', false,
    'error', SQLERRM,
    'article_id', p_article_id
  );
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION trigger_article_generation_dual(UUID, UUID, UUID) TO authenticated;

-- Step 3: Update approve_preview_safely to work with dual IDs
CREATE OR REPLACE FUNCTION approve_preview_safely(
  p_preview_id UUID,
  p_user_id UUID DEFAULT NULL,
  p_customer_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_result JSONB;
  v_preview_exists BOOLEAN;
  v_effective_user_id UUID;
  v_effective_customer_id UUID;
  v_article_id UUID;
BEGIN
  -- Check if preview exists
  SELECT EXISTS(SELECT 1 FROM article_previews WHERE id = p_preview_id) INTO v_preview_exists;

  IF NOT v_preview_exists THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Preview not found',
      'preview_id', p_preview_id
    );
  END IF;

  -- Get effective IDs using dual ID system
  v_effective_user_id := get_effective_user_id(p_user_id, p_customer_id);
  v_effective_customer_id := get_effective_customer_id(p_customer_id, p_user_id);

  -- Create article from preview
  INSERT INTO articles (
    title,
    content,
    user_id,
    customer_id,
    status,
    workflow_stage,
    created_at
  )
  SELECT
    title,
    content,
    v_effective_user_id,
    v_effective_customer_id,
    'generating',
    'queued_for_generation',
    NOW()
  FROM article_previews
  WHERE id = p_preview_id
  RETURNING id INTO v_article_id;

  -- Update preview status
  UPDATE article_previews
  SET
    status = 'approved',
    approved_at = NOW()
  WHERE id = p_preview_id;

  -- Return success
  RETURN jsonb_build_object(
    'success', true,
    'message', 'Preview approved successfully',
    'article_id', v_article_id,
    'user_id', v_effective_user_id,
    'customer_id', v_effective_customer_id
  );

EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object(
    'success', false,
    'error', SQLERRM,
    'preview_id', p_preview_id
  );
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION approve_preview_safely(UUID, UUID, UUID) TO authenticated;

-- Step 4: Test the functions
SELECT 'Testing functions...' as test_phase;

-- Test trigger_article_generation_directly
-- SELECT trigger_article_generation_directly('1d08d9d6-47e7-45d8-823b-b2aebffa6e66');

-- Test trigger_article_generation_dual
-- SELECT trigger_article_generation_dual('1d08d9d6-47e7-45d8-823b-b2aebffa6e66', '543ee13b-2aee-46c0-bfde-c3ec127f6af0', NULL);

-- Test approve_preview_safely
-- SELECT approve_preview_safely('preview-id-here', '543ee13b-2aee-46c0-bfde-c3ec127f6af0', NULL);

SELECT 'Functions created successfully!' as completion_status; 