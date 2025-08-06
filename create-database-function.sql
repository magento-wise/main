-- Create the database function for direct article triggering
-- Run this in Supabase SQL Editor

-- Step 1: Create the function
CREATE OR REPLACE FUNCTION trigger_article_generation_directly(p_article_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_result JSONB;
  v_article_exists BOOLEAN;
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
  
  -- Get customer_id from the customers table using user_id from articles
  SELECT c.id INTO v_customer_id
  FROM customers c
  JOIN articles a ON c.user_id = a.user_id
  WHERE a.id = p_article_id;
  
  IF v_customer_id IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Customer not found for article',
      'article_id', p_article_id
    );
  END IF;
  
  -- Update article status
  UPDATE articles 
  SET 
    status = 'generating',
    workflow_stage = 'generating_content'
  WHERE id = p_article_id;
  
  -- Create processing event with customer_id
  INSERT INTO processing_events (
    article_id,
    customer_id,
    event_type,
    progress_percentage,
    created_at
  ) VALUES (
    p_article_id,
    v_customer_id,
    'approval_service_trigger',
    30,
    NOW()
  );
  
  -- Return success
  RETURN jsonb_build_object(
    'success', true,
    'message', 'Article generation triggered directly',
    'article_id', p_article_id,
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

-- Step 2: Grant execute permission
GRANT EXECUTE ON FUNCTION trigger_article_generation_directly(UUID) TO authenticated;

-- Step 3: Test the function
SELECT trigger_article_generation_directly('1d08d9d6-47e7-45d8-823b-b2aebffa6e66'); 