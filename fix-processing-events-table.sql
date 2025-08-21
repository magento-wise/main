-- Fix processing_events table structure
-- This handles the missing user_id column issue

-- PHASE 1: CHECK CURRENT TABLE STRUCTURE

-- Check what columns exist in processing_events
SELECT 
  'Current processing_events columns' as info,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns 
WHERE table_name = 'processing_events'
  AND table_schema = 'public'
ORDER BY ordinal_position;

-- PHASE 2: ADD user_id COLUMN IF IT DOESN'T EXIST

-- Add user_id column to processing_events
ALTER TABLE processing_events ADD COLUMN IF NOT EXISTS user_id UUID;

-- PHASE 3: UPDATE THE FUNCTION TO HANDLE MISSING COLUMN

-- Drop the existing function
DROP FUNCTION IF EXISTS trigger_article_generation_directly(UUID);

-- Recreate the function without user_id dependency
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

  -- Create processing event (only with customer_id for now)
  INSERT INTO processing_events (
    article_id,
    customer_id,
    event_type,
    progress_percentage,
    created_at
  ) VALUES (
    p_article_id,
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

-- PHASE 4: CREATE SIMPLE PROCESSING EVENTS FUNCTION

-- Function to insert processing events safely
CREATE OR REPLACE FUNCTION insert_processing_event_safe(
  p_article_id UUID,
  p_customer_id UUID,
  p_event_type TEXT,
  p_progress_percentage INTEGER DEFAULT 0
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_result JSONB;
BEGIN
  -- Insert processing event with only existing columns
  INSERT INTO processing_events (
    article_id,
    customer_id,
    event_type,
    progress_percentage,
    created_at
  ) VALUES (
    p_article_id,
    p_customer_id,
    p_event_type,
    p_progress_percentage,
    NOW()
  );
  
  RETURN jsonb_build_object(
    'success', true,
    'message', 'Processing event created successfully',
    'article_id', p_article_id,
    'customer_id', p_customer_id
  );
  
EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object(
    'success', false,
    'error', SQLERRM
  );
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION insert_processing_event_safe(UUID, UUID, TEXT, INTEGER) TO authenticated;

-- PHASE 5: UPDATE ARTICLES TO TRIGGER GENERATION

-- Update all stuck articles
UPDATE articles 
SET 
  status = 'generating',
  workflow_stage = 'generating_content'
WHERE status = 'generating' 
  AND workflow_stage = 'queued_for_generation'
  AND full_article_generated_at IS NULL;

-- PHASE 6: CREATE PROCESSING EVENTS FOR STUCK ARTICLES

-- Insert processing events for stuck articles
INSERT INTO processing_events (
  article_id,
  customer_id,
  event_type,
  progress_percentage,
  created_at
)
SELECT 
  a.id as article_id,
  a.customer_id,
  'fix_trigger_generation' as event_type,
  30 as progress_percentage,
  NOW() as created_at
FROM articles a
WHERE a.status = 'generating' 
  AND a.workflow_stage = 'generating_content'
  AND a.full_article_generated_at IS NULL
  AND a.id NOT IN (
    SELECT DISTINCT article_id 
    FROM processing_events 
    WHERE event_type = 'fix_trigger_generation'
  );

-- PHASE 7: VERIFICATION

-- Check table structure
SELECT 
  'Final processing_events structure' as info,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns 
WHERE table_name = 'processing_events'
  AND table_schema = 'public'
ORDER BY ordinal_position;

-- Test the function
SELECT 
  'Function test' as test_type,
  trigger_article_generation_directly('1d08d9d6-47e7-45d8-823b-b2aebffa6e66') as result;

-- Show results
SELECT 
  'Articles updated' as status,
  COUNT(*) as count
FROM articles 
WHERE status = 'generating' 
  AND workflow_stage = 'generating_content';

SELECT 
  'Processing events created' as status,
  COUNT(*) as count
FROM processing_events 
WHERE event_type = 'fix_trigger_generation';

SELECT 'Processing events table fixed successfully!' as completion_status; 