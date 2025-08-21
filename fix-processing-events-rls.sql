-- Fix RLS policies on processing_events table

-- Drop existing policies
DROP POLICY IF EXISTS "Users can view their own processing events" ON processing_events;
DROP POLICY IF EXISTS "Users can create their own processing events" ON processing_events;
DROP POLICY IF EXISTS "Users can update their own processing events" ON processing_events;
DROP POLICY IF EXISTS "Users can delete their own processing events" ON processing_events;

-- Create new simplified policies that work with direct user_id queries
CREATE POLICY "Users can view their own processing events"
ON processing_events FOR SELECT
USING (auth.uid()::text = user_id::text);

CREATE POLICY "Users can create their own processing events"
ON processing_events FOR INSERT
WITH CHECK (auth.uid()::text = user_id::text);

CREATE POLICY "Users can update their own processing events"
ON processing_events FOR UPDATE
USING (auth.uid()::text = user_id::text);

CREATE POLICY "Users can delete their own processing events"
ON processing_events FOR DELETE
USING (auth.uid()::text = user_id::text);

-- Ensure the user_id column exists and is properly typed
ALTER TABLE processing_events 
ALTER COLUMN user_id TYPE uuid USING user_id::uuid;

-- Add foreign key constraint if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'processing_events_user_id_fkey'
  ) THEN
    ALTER TABLE processing_events 
    ADD CONSTRAINT processing_events_user_id_fkey 
    FOREIGN KEY (user_id) REFERENCES auth.users(id);
  END IF;
END $$;

-- Ensure the index exists
CREATE INDEX IF NOT EXISTS idx_processing_events_user_id 
ON processing_events(user_id);

-- Test the policies by checking if they exist
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies 
WHERE tablename = 'processing_events'
ORDER BY policyname;

-- Verify the table structure
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns 
WHERE table_name = 'processing_events'
ORDER BY ordinal_position;

RAISE NOTICE 'RLS policies for processing_events have been updated'; 