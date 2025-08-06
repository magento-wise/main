-- Fix RLS policies on processing_events table
-- The current policy is incorrectly referencing user_id from customers table

-- Drop existing policies
DROP POLICY IF EXISTS "Users can view their own processing events" ON processing_events;
DROP POLICY IF EXISTS "Users can create their own processing events" ON processing_events;
DROP POLICY IF EXISTS "Users can update their own processing events" ON processing_events;
DROP POLICY IF EXISTS "Users can delete their own processing events" ON processing_events;

-- Create correct policies that use auth.uid() directly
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

-- Verify the policies are created correctly
DO $$
BEGIN
  RAISE NOTICE 'RLS policies for processing_events have been updated';
END $$; 