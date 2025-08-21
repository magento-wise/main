-- Create a function to trigger article generation directly from database
CREATE OR REPLACE FUNCTION trigger_article_generation_directly(p_article_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_result JSONB;
  v_article_exists BOOLEAN;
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
  
  -- Update article status
  UPDATE articles 
  SET 
    status = 'generating',
    workflow_stage = 'generating_content',
    updated_at = NOW()
  WHERE id = p_article_id;
  
  -- Create processing event
  INSERT INTO processing_events (
    article_id,
    event_type,
    progress_percentage,
    created_at
  ) VALUES (
    p_article_id,
    'direct_function_trigger',
    30,
    NOW()
  );
  
  -- Return success
  RETURN jsonb_build_object(
    'success', true,
    'message', 'Article generation triggered directly',
    'article_id', p_article_id,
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

-- Test the function
-- SELECT trigger_article_generation_directly('1d08d9d6-47e7-45d8-823b-b2aebffa6e66'); 