-- Standardize processing_events to use user_id instead of customer_id
-- Run this in Supabase SQL Editor

-- Step 1: Add user_id column if it doesn't exist
ALTER TABLE processing_events 
ADD COLUMN IF NOT EXISTS user_id UUID;

-- Step 2: Populate user_id from articles table
UPDATE processing_events 
SET user_id = a.user_id
FROM articles a
WHERE processing_events.article_id = a.id
  AND processing_events.user_id IS NULL;

-- Step 3: Make user_id NOT NULL (after populating)
ALTER TABLE processing_events 
ALTER COLUMN user_id SET NOT NULL;

-- Step 4: Drop customer_id column if it exists
ALTER TABLE processing_events 
DROP COLUMN IF EXISTS customer_id;

-- Step 5: Create index on user_id
CREATE INDEX IF NOT EXISTS idx_processing_events_user_id ON processing_events(user_id);

-- Step 6: Update RLS policies to use user_id
DROP POLICY IF EXISTS "Users can view their own processing events" ON processing_events;
DROP POLICY IF EXISTS "Users can create their own processing events" ON processing_events;
DROP POLICY IF EXISTS "Users can update their own processing events" ON processing_events;
DROP POLICY IF EXISTS "Users can delete their own processing events" ON processing_events;

-- Create new policies using user_id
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

-- Step 7: Verify the changes
SELECT 
  'Verification' as check_type,
  COUNT(*) as total_records,
  COUNT(CASE WHEN user_id IS NOT NULL THEN 1 END) as with_user_id,
  COUNT(CASE WHEN customer_id IS NOT NULL THEN 1 END) as with_customer_id
FROM processing_events; 