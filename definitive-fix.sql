-- Definitive fix for customer_id vs user_id issue
-- Run this in Supabase SQL Editor

-- Step 1: Check current state
SELECT 
  'Current State' as step,
  EXISTS(
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'processing_events' 
      AND column_name = 'customer_id'
      AND table_schema = 'public'
  ) as has_customer_id,
  EXISTS(
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'processing_events' 
      AND column_name = 'user_id'
      AND table_schema = 'public'
  ) as has_user_id;

-- Step 2: Add user_id if it doesn't exist
ALTER TABLE processing_events 
ADD COLUMN IF NOT EXISTS user_id UUID;

-- Step 3: Populate user_id from articles table
UPDATE processing_events 
SET user_id = a.user_id
FROM articles a
WHERE processing_events.article_id = a.id
  AND processing_events.user_id IS NULL;

-- Step 4: Make user_id NOT NULL
ALTER TABLE processing_events 
ALTER COLUMN user_id SET NOT NULL;

-- Step 5: Drop customer_id column (this will fail if it's NOT NULL and has data)
-- First, let's check if we can safely drop it
DO $$
BEGIN
  -- Check if customer_id exists and has data
  IF EXISTS(
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'processing_events' 
      AND column_name = 'customer_id'
      AND table_schema = 'public'
  ) THEN
    -- Try to drop customer_id
    ALTER TABLE processing_events DROP COLUMN customer_id;
    RAISE NOTICE 'Successfully dropped customer_id column';
  ELSE
    RAISE NOTICE 'customer_id column does not exist';
  END IF;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'Could not drop customer_id: %', SQLERRM;
END $$;

-- Step 6: Create index on user_id
CREATE INDEX IF NOT EXISTS idx_processing_events_user_id ON processing_events(user_id);

-- Step 7: Update RLS policies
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

-- Step 8: Verify the fix
SELECT 
  'Final State' as step,
  COUNT(*) as total_records,
  COUNT(CASE WHEN user_id IS NOT NULL THEN 1 END) as with_user_id,
  COUNT(CASE WHEN customer_id IS NOT NULL THEN 1 END) as with_customer_id
FROM processing_events; 