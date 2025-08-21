-- Dual ID Support System - Seamless user_id OR customer_id reading
-- This allows all tables to work with either user_id or customer_id seamlessly

-- PHASE 1: ADD user_id TO ALL TABLES THAT USE customer_id
-- This ensures all tables have both columns available

-- Add user_id to all tables that currently use customer_id
ALTER TABLE processing_events ADD COLUMN IF NOT EXISTS user_id UUID;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS user_id UUID;
ALTER TABLE youtube_channels ADD COLUMN IF NOT EXISTS user_id UUID;
ALTER TABLE article_banners ADD COLUMN IF NOT EXISTS user_id UUID;
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS user_id UUID;
ALTER TABLE platform_connections ADD COLUMN IF NOT EXISTS user_id UUID;
ALTER TABLE publishing_queue ADD COLUMN IF NOT EXISTS user_id UUID;
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS user_id UUID;
ALTER TABLE ai_service_usage ADD COLUMN IF NOT EXISTS user_id UUID;
ALTER TABLE youtube_api_keys ADD COLUMN IF NOT EXISTS user_id UUID;
ALTER TABLE daily_banner_previews ADD COLUMN IF NOT EXISTS user_id UUID;

-- PHASE 2: CREATE HELPER FUNCTIONS FOR SEAMLESS ID READING

-- Function to get user_id from customer_id
CREATE OR REPLACE FUNCTION get_user_id_from_customer_id(p_customer_id UUID)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_id UUID;
BEGIN
  SELECT user_id INTO v_user_id
  FROM customers
  WHERE id = p_customer_id;
  
  RETURN v_user_id;
END;
$$;

-- Function to get customer_id from user_id
CREATE OR REPLACE FUNCTION get_customer_id_from_user_id(p_user_id UUID)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_customer_id UUID;
BEGIN
  SELECT id INTO v_customer_id
  FROM customers
  WHERE user_id = p_user_id;
  
  RETURN v_customer_id;
END;
$$;

-- Function to get the effective user_id (either direct or from customer_id)
CREATE OR REPLACE FUNCTION get_effective_user_id(p_user_id UUID DEFAULT NULL, p_customer_id UUID DEFAULT NULL)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_effective_user_id UUID;
BEGIN
  -- If user_id is provided, use it
  IF p_user_id IS NOT NULL THEN
    v_effective_user_id := p_user_id;
  -- If customer_id is provided, convert to user_id
  ELSIF p_customer_id IS NOT NULL THEN
    v_effective_user_id := get_user_id_from_customer_id(p_customer_id);
  ELSE
    v_effective_user_id := NULL;
  END IF;
  
  RETURN v_effective_user_id;
END;
$$;

-- Function to get the effective customer_id (either direct or from user_id)
CREATE OR REPLACE FUNCTION get_effective_customer_id(p_customer_id UUID DEFAULT NULL, p_user_id UUID DEFAULT NULL)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_effective_customer_id UUID;
BEGIN
  -- If customer_id is provided, use it
  IF p_customer_id IS NOT NULL THEN
    v_effective_customer_id := p_customer_id;
  -- If user_id is provided, convert to customer_id
  ELSIF p_user_id IS NOT NULL THEN
    v_effective_customer_id := get_customer_id_from_user_id(p_user_id);
  ELSE
    v_effective_customer_id := NULL;
  END IF;
  
  RETURN v_effective_customer_id;
END;
$$;

-- PHASE 3: CREATE DUAL-ID VIEWS FOR SEAMLESS READING

-- View for processing_events with dual ID support
CREATE OR REPLACE VIEW processing_events_dual AS
SELECT 
  pe.*,
  COALESCE(pe.user_id, get_user_id_from_customer_id(pe.customer_id)) as effective_user_id,
  COALESCE(pe.customer_id, get_customer_id_from_user_id(pe.user_id)) as effective_customer_id
FROM processing_events pe;

-- View for articles with dual ID support
CREATE OR REPLACE VIEW articles_dual AS
SELECT 
  a.*,
  COALESCE(a.user_id, get_user_id_from_customer_id(a.customer_id)) as effective_user_id,
  COALESCE(a.customer_id, get_customer_id_from_user_id(a.user_id)) as effective_customer_id
FROM articles a;

-- View for youtube_channels with dual ID support
CREATE OR REPLACE VIEW youtube_channels_dual AS
SELECT 
  yc.*,
  COALESCE(yc.user_id, get_user_id_from_customer_id(yc.customer_id)) as effective_user_id,
  COALESCE(yc.customer_id, get_customer_id_from_user_id(yc.user_id)) as effective_customer_id
FROM youtube_channels yc;

-- PHASE 4: CREATE DUAL-ID FUNCTIONS FOR WRITING

-- Function to insert processing_events with dual ID support
CREATE OR REPLACE FUNCTION insert_processing_events_dual(
  p_article_id UUID,
  p_user_id UUID DEFAULT NULL,
  p_customer_id UUID DEFAULT NULL,
  p_event_type TEXT,
  p_progress_percentage INTEGER DEFAULT 0
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_effective_user_id UUID;
  v_effective_customer_id UUID;
  v_result JSONB;
BEGIN
  -- Get effective IDs
  v_effective_user_id := get_effective_user_id(p_user_id, p_customer_id);
  v_effective_customer_id := get_effective_customer_id(p_customer_id, p_user_id);
  
  -- Insert with both IDs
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
    p_event_type,
    p_progress_percentage,
    NOW()
  );
  
  RETURN jsonb_build_object(
    'success', true,
    'message', 'Processing event created with dual ID support',
    'user_id', v_effective_user_id,
    'customer_id', v_effective_customer_id
  );
  
EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object(
    'success', false,
    'error', SQLERRM
  );
END;
$$;

-- Function to update articles with dual ID support
CREATE OR REPLACE FUNCTION update_article_dual(
  p_article_id UUID,
  p_user_id UUID DEFAULT NULL,
  p_customer_id UUID DEFAULT NULL,
  p_status TEXT DEFAULT NULL,
  p_workflow_stage TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_effective_user_id UUID;
  v_effective_customer_id UUID;
  v_result JSONB;
BEGIN
  -- Get effective IDs
  v_effective_user_id := get_effective_user_id(p_user_id, p_customer_id);
  v_effective_customer_id := get_effective_customer_id(p_customer_id, p_user_id);
  
  -- Update article
  UPDATE articles
  SET 
    user_id = COALESCE(v_effective_user_id, user_id),
    customer_id = COALESCE(v_effective_customer_id, customer_id),
    status = COALESCE(p_status, status),
    workflow_stage = COALESCE(p_workflow_stage, workflow_stage)
  WHERE id = p_article_id;
  
  RETURN jsonb_build_object(
    'success', true,
    'message', 'Article updated with dual ID support',
    'user_id', v_effective_user_id,
    'customer_id', v_effective_customer_id
  );
  
EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object(
    'success', false,
    'error', SQLERRM
  );
END;
$$;

-- PHASE 5: UPDATE RLS POLICIES FOR DUAL ID SUPPORT

-- Drop existing policies
DROP POLICY IF EXISTS "Users can view their own processing events" ON processing_events;
DROP POLICY IF EXISTS "Users can create their own processing events" ON processing_events;
DROP POLICY IF EXISTS "Users can update their own processing events" ON processing_events;
DROP POLICY IF EXISTS "Users can delete their own processing events" ON processing_events;

-- Create dual ID policies for processing_events
CREATE POLICY "Users can view their own processing events (dual ID)"
ON processing_events FOR SELECT
USING (
  auth.uid() = user_id OR 
  auth.uid() = get_user_id_from_customer_id(customer_id)
);

CREATE POLICY "Users can create their own processing events (dual ID)"
ON processing_events FOR INSERT
WITH CHECK (
  auth.uid() = user_id OR 
  auth.uid() = get_user_id_from_customer_id(customer_id)
);

CREATE POLICY "Users can update their own processing events (dual ID)"
ON processing_events FOR UPDATE
USING (
  auth.uid() = user_id OR 
  auth.uid() = get_user_id_from_customer_id(customer_id)
);

CREATE POLICY "Users can delete their own processing events (dual ID)"
ON processing_events FOR DELETE
USING (
  auth.uid() = user_id OR 
  auth.uid() = get_user_id_from_customer_id(customer_id)
);

-- PHASE 6: POPULATE user_id FROM customer_id WHERE MISSING

-- Populate user_id from customer_id for all tables
UPDATE processing_events 
SET user_id = get_user_id_from_customer_id(customer_id)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

UPDATE articles 
SET user_id = get_user_id_from_customer_id(customer_id)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

UPDATE youtube_channels 
SET user_id = get_user_id_from_customer_id(customer_id)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

UPDATE article_banners 
SET user_id = get_user_id_from_customer_id(customer_id)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

UPDATE notifications 
SET user_id = get_user_id_from_customer_id(customer_id)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

UPDATE platform_connections 
SET user_id = get_user_id_from_customer_id(customer_id)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

UPDATE publishing_queue 
SET user_id = get_user_id_from_customer_id(customer_id)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

UPDATE reviews 
SET user_id = get_user_id_from_customer_id(customer_id)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

UPDATE ai_service_usage 
SET user_id = get_user_id_from_customer_id(customer_id)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

UPDATE youtube_api_keys 
SET user_id = get_user_id_from_customer_id(customer_id)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

UPDATE daily_banner_previews 
SET user_id = get_user_id_from_customer_id(customer_id)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

-- PHASE 7: VERIFICATION AND TESTING

-- Test the dual ID functions
SELECT 'Testing dual ID functions...' as test_phase;

-- Test get_effective_user_id
SELECT 
  'get_effective_user_id test' as test_name,
  get_effective_user_id('543ee13b-2aee-46c0-bfde-c3ec127f6af0', NULL) as direct_user_id,
  get_effective_user_id(NULL, 'some-customer-id') as from_customer_id;

-- Test get_effective_customer_id
SELECT 
  'get_effective_customer_id test' as test_name,
  get_effective_customer_id('some-customer-id', NULL) as direct_customer_id,
  get_effective_customer_id(NULL, '543ee13b-2aee-46c0-bfde-c3ec127f6af0') as from_user_id;

-- Show dual ID views
SELECT 
  'Dual ID Views Available' as status,
  'processing_events_dual' as view_name,
  COUNT(*) as record_count
FROM processing_events_dual
UNION ALL
SELECT 
  'Dual ID Views Available' as status,
  'articles_dual' as view_name,
  COUNT(*) as record_count
FROM articles_dual;

-- Show migration results
SELECT 
  'Migration Results' as section,
  'processing_events' as table_name,
  COUNT(*) as total_records,
  COUNT(user_id) as with_user_id,
  COUNT(customer_id) as with_customer_id
FROM processing_events
UNION ALL
SELECT 
  'Migration Results' as section,
  'articles' as table_name,
  COUNT(*) as total_records,
  COUNT(user_id) as with_user_id,
  COUNT(customer_id) as with_customer_id
FROM articles;

-- PHASE 8: USAGE EXAMPLES

SELECT 'USAGE EXAMPLES:' as examples_header;

-- Example 1: Insert processing event with user_id
-- SELECT insert_processing_events_dual(
--   'article-id-here',
--   'user-id-here',  -- user_id
--   NULL,            -- customer_id (NULL)
--   'test_event',
--   50
-- );

-- Example 2: Insert processing event with customer_id
-- SELECT insert_processing_events_dual(
--   'article-id-here',
--   NULL,            -- user_id (NULL)
--   'customer-id-here', -- customer_id
--   'test_event',
--   50
-- );

-- Example 3: Update article with user_id
-- SELECT update_article_dual(
--   'article-id-here',
--   'user-id-here',  -- user_id
--   NULL,            -- customer_id (NULL)
--   'generating',
--   'generating_content'
-- );

SELECT 'Dual ID Support System Complete!' as completion_status; 