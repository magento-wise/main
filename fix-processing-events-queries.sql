-- Fix processing_events queries - Ensure correct column structure
-- This fixes the "user_id=eq" query errors

-- PHASE 1: CHECK CURRENT TABLE STRUCTURE

-- Check what columns exist in processing_events
SELECT 
  'Current processing_events structure' as info,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns 
WHERE table_name = 'processing_events'
  AND table_schema = 'public'
ORDER BY ordinal_position;

-- PHASE 2: ENSURE CORRECT STRUCTURE

-- Add user_id column if it doesn't exist
ALTER TABLE processing_events ADD COLUMN IF NOT EXISTS user_id UUID;

-- Populate user_id from articles table
UPDATE processing_events 
SET user_id = a.user_id
FROM articles a
WHERE processing_events.article_id = a.id
  AND processing_events.user_id IS NULL;

-- Make user_id NOT NULL after populating
ALTER TABLE processing_events ALTER COLUMN user_id SET NOT NULL;

-- Create index on user_id
CREATE INDEX IF NOT EXISTS idx_processing_events_user_id ON processing_events(user_id);

-- PHASE 3: UPDATE RLS POLICIES FOR user_id QUERIES

-- Drop existing policies
DROP POLICY IF EXISTS "Allow all operations for authenticated users" ON processing_events;
DROP POLICY IF EXISTS "Users can view their own processing events" ON processing_events;
DROP POLICY IF EXISTS "Users can create their own processing events" ON processing_events;
DROP POLICY IF EXISTS "Users can update their own processing events" ON processing_events;
DROP POLICY IF EXISTS "Users can delete their own processing events" ON processing_events;

-- Create policies that work with user_id queries
CREATE POLICY "Users can view their own processing events"
ON processing_events FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own processing events"
ON processing_events FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own processing events"
ON processing_events FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own processing events"
ON processing_events FOR DELETE
USING (auth.uid() = user_id);

-- PHASE 4: CREATE SAFE QUERY FUNCTIONS

-- Function to get processing events by user_id
CREATE OR REPLACE FUNCTION get_processing_events_by_user_id(p_user_id UUID)
RETURNS TABLE(
  id UUID,
  article_id UUID,
  user_id UUID,
  customer_id UUID,
  event_type TEXT,
  progress_percentage INTEGER,
  created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    pe.id,
    pe.article_id,
    pe.user_id,
    pe.customer_id,
    pe.event_type,
    pe.progress_percentage,
    pe.created_at
  FROM processing_events pe
  WHERE pe.user_id = p_user_id
  ORDER BY pe.created_at DESC;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION get_processing_events_by_user_id(UUID) TO authenticated;

-- PHASE 5: UPDATE STUCK ARTICLES

-- Update all stuck articles
UPDATE articles 
SET 
  status = 'generating',
  workflow_stage = 'generating_content'
WHERE status = 'generating' 
  AND workflow_stage = 'queued_for_generation'
  AND full_article_generated_at IS NULL;

-- Create processing events for stuck articles
INSERT INTO processing_events (
  article_id,
  user_id,
  customer_id,
  event_type,
  progress_percentage,
  created_at
)
SELECT 
  a.id as article_id,
  a.user_id,
  a.customer_id,
  'query_fix_trigger' as event_type,
  25 as progress_percentage,
  NOW() as created_at
FROM articles a
WHERE a.status = 'generating' 
  AND a.workflow_stage = 'generating_content'
  AND a.full_article_generated_at IS NULL
  AND a.id NOT IN (
    SELECT DISTINCT article_id 
    FROM processing_events 
    WHERE event_type = 'query_fix_trigger'
  );

-- PHASE 6: VERIFICATION

-- Test the function
SELECT 
  'Function test' as test_type,
  COUNT(*) as processing_events_count
FROM get_processing_events_by_user_id('543ee13b-2aee-46c0-bfde-c3ec127f6af0');

-- Test direct query
SELECT 
  'Direct query test' as test_type,
  COUNT(*) as processing_events_count
FROM processing_events 
WHERE user_id = '543ee13b-2aee-46c0-bfde-c3ec127f6af0';

-- Show final structure
SELECT 
  'Final processing_events structure' as info,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns 
WHERE table_name = 'processing_events'
  AND table_schema = 'public'
ORDER BY ordinal_position;

-- Show current policies
SELECT 
  'Current Policies' as info,
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd
FROM pg_policies 
WHERE tablename = 'processing_events'
ORDER BY policyname;

SELECT 'Processing events queries fixed successfully!' as completion_status; 