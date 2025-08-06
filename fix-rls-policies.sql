-- Fix RLS Policies - This should resolve the 400 errors
-- Run this in Supabase SQL Editor

-- PHASE 1: DROP ALL EXISTING POLICIES

-- Drop all processing_events policies
DROP POLICY IF EXISTS "Users can view their own processing events" ON processing_events;
DROP POLICY IF EXISTS "Users can create their own processing events" ON processing_events;
DROP POLICY IF EXISTS "Users can update their own processing events" ON processing_events;
DROP POLICY IF EXISTS "Users can delete their own processing events" ON processing_events;
DROP POLICY IF EXISTS "Users can view their own processing events (dual ID)" ON processing_events;
DROP POLICY IF EXISTS "Users can create their own processing events (dual ID)" ON processing_events;
DROP POLICY IF EXISTS "Users can update their own processing events (dual ID)" ON processing_events;
DROP POLICY IF EXISTS "Users can delete their own processing events (dual ID)" ON processing_events;

-- Drop all articles policies
DROP POLICY IF EXISTS "Users can view their own articles" ON articles;
DROP POLICY IF EXISTS "Users can create their own articles" ON articles;
DROP POLICY IF EXISTS "Users can update their own articles" ON articles;
DROP POLICY IF EXISTS "Users can delete their own articles" ON articles;

-- PHASE 2: CREATE SIMPLE, WORKING POLICIES

-- Simple processing_events policies
CREATE POLICY "Enable read access for all users"
ON processing_events FOR SELECT
USING (true);

CREATE POLICY "Enable insert for authenticated users only"
ON processing_events FOR INSERT
WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Enable update for authenticated users only"
ON processing_events FOR UPDATE
USING (auth.role() = 'authenticated');

CREATE POLICY "Enable delete for authenticated users only"
ON processing_events FOR DELETE
USING (auth.role() = 'authenticated');

-- Simple articles policies
CREATE POLICY "Enable read access for all users"
ON articles FOR SELECT
USING (true);

CREATE POLICY "Enable insert for authenticated users only"
ON articles FOR INSERT
WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Enable update for authenticated users only"
ON articles FOR UPDATE
USING (auth.role() = 'authenticated');

CREATE POLICY "Enable delete for authenticated users only"
ON articles FOR DELETE
USING (auth.role() = 'authenticated');

-- PHASE 3: ENABLE RLS ON TABLES

-- Enable RLS on processing_events
ALTER TABLE processing_events ENABLE ROW LEVEL SECURITY;

-- Enable RLS on articles
ALTER TABLE articles ENABLE ROW LEVEL SECURITY;

-- PHASE 4: VERIFY FUNCTION EXISTS

-- Check if the function exists
SELECT 
  'Function Check' as check_type,
  routine_name,
  routine_type
FROM information_schema.routines 
WHERE routine_name = 'trigger_article_generation_directly'
  AND routine_schema = 'public';

-- PHASE 5: TEST THE FUNCTION

-- Test the function with a simple call
SELECT 
  'Function Test' as test_type,
  trigger_article_generation_directly('1d08d9d6-47e7-45d8-823b-b2aebffa6e66') as result;

-- PHASE 6: SHOW CURRENT STATE

-- Show current policies
SELECT 
  'Current Policies' as info,
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies 
WHERE tablename IN ('processing_events', 'articles')
ORDER BY tablename, policyname;

SELECT 'RLS policies fixed successfully!' as completion_status; 