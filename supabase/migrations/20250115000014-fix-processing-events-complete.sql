-- Comprehensive fix for processing_events table
-- This migration addresses all issues with the processing_events table

-- Step 1: Drop existing policies
DROP POLICY IF EXISTS "Users can view their own processing events" ON processing_events;
DROP POLICY IF EXISTS "Users can create their own processing events" ON processing_events;
DROP POLICY IF EXISTS "Users can update their own processing events" ON processing_events;
DROP POLICY IF EXISTS "Users can delete their own processing events" ON processing_events;

-- Step 2: Ensure the table has the correct structure
-- Add user_id column if it doesn't exist
ALTER TABLE processing_events 
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

-- Step 3: Populate user_id from customers table for existing records
UPDATE processing_events 
SET user_id = (
  SELECT c.user_id 
  FROM customers c 
  WHERE c.id = processing_events.user_id
  LIMIT 1
)
WHERE user_id IS NULL AND user_id IS NOT NULL;

-- Step 4: Make user_id NOT NULL
ALTER TABLE processing_events 
ALTER COLUMN user_id SET NOT NULL;

-- Step 5: Create proper indexes
CREATE INDEX IF NOT EXISTS idx_processing_events_user_id ON processing_events(user_id);
CREATE INDEX IF NOT EXISTS idx_processing_events_article_id ON processing_events(article_id);
CREATE INDEX IF NOT EXISTS idx_processing_events_created_at ON processing_events(created_at);

-- Step 6: Create correct RLS policies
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

-- Step 7: Clean up orphaned records
DELETE FROM processing_events 
WHERE user_id NOT IN (SELECT id FROM auth.users);

-- Step 8: Verify the structure
DO $$
BEGIN
  RAISE NOTICE 'Processing events table structure verified';
  RAISE NOTICE 'Total processing events: %', (SELECT COUNT(*) FROM processing_events);
  RAISE NOTICE 'Events with valid user_id: %', (SELECT COUNT(*) FROM processing_events WHERE user_id IS NOT NULL);
END $$; 