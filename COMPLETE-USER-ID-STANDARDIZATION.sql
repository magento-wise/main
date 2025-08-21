-- Complete user_id standardization - NO customer_id references
-- Run this in Supabase SQL Editor

-- Step 1: Add user_id column to processing_events
ALTER TABLE processing_events 
ADD COLUMN IF NOT EXISTS user_id UUID;

-- Step 2: Populate user_id from articles table
UPDATE processing_events 
SET user_id = a.user_id
FROM articles a
WHERE processing_events.article_id = a.id
  AND processing_events.user_id IS NULL;

-- Step 3: Make user_id NOT NULL
ALTER TABLE processing_events 
ALTER COLUMN user_id SET NOT NULL;

-- Step 4: Drop customer_id column completely
ALTER TABLE processing_events 
DROP COLUMN IF EXISTS customer_id;

-- Step 5: Create index on user_id
CREATE INDEX IF NOT EXISTS idx_processing_events_user_id ON processing_events(user_id);

-- Step 6: Update RLS policies to use ONLY user_id
DROP POLICY IF EXISTS "Users can view their own processing events" ON processing_events;
DROP POLICY IF EXISTS "Users can create their own processing events" ON processing_events;
DROP POLICY IF EXISTS "Users can update their own processing events" ON processing_events;
DROP POLICY IF EXISTS "Users can delete their own processing events" ON processing_events;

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

-- Step 7: Update all stuck articles
UPDATE articles 
SET 
  status = 'generating',
  workflow_stage = 'generating_content'
WHERE status = 'generating' 
  AND workflow_stage = 'queued_for_generation'
  AND full_article_generated_at IS NULL;

-- Step 8: Create processing events using ONLY user_id
INSERT INTO processing_events (
  article_id,
  user_id,
  event_type,
  progress_percentage,
  created_at
)
SELECT 
  a.id as article_id,
  a.user_id,
  'complete_user_id_fix' as event_type,
  30 as progress_percentage,
  NOW() as created_at
FROM articles a
WHERE a.status = 'generating' 
  AND a.workflow_stage = 'generating_content'
  AND a.full_article_generated_at IS NULL
  AND a.id NOT IN (
    SELECT DISTINCT article_id 
    FROM processing_events 
    WHERE event_type = 'complete_user_id_fix'
  );

-- Step 9: Show results
SELECT 
  'Articles Updated' as step,
  COUNT(*) as count
FROM articles 
WHERE status = 'generating' 
  AND workflow_stage = 'generating_content';

SELECT 
  'Processing Events Created' as step,
  COUNT(*) as count
FROM processing_events 
WHERE event_type = 'complete_user_id_fix';

-- Step 10: Verify user_id standardization
SELECT 
  'Verification' as check_type,
  COUNT(*) as total_records,
  COUNT(CASE WHEN user_id IS NOT NULL THEN 1 END) as with_user_id
FROM processing_events;

-- Step 11: Show fixed articles
SELECT 
  'Fixed Articles' as step,
  id,
  title,
  status,
  workflow_stage
FROM articles 
WHERE status = 'generating' 
  AND workflow_stage = 'generating_content'
ORDER BY created_at DESC
LIMIT 10;