-- Test and fix approval system issues

-- 1. Check if approve_preview_unified function exists and works
SELECT 
  routine_name,
  routine_type,
  data_type
FROM information_schema.routines 
WHERE routine_name = 'approve_preview_unified';

-- 2. Check if processing_events table exists and has correct structure
SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns 
WHERE table_name = 'processing_events'
ORDER BY ordinal_position;

-- 3. Check RLS policies on processing_events
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies 
WHERE tablename = 'processing_events';

-- 4. Test the approval function with a sample preview
-- First, let's see what previews are available
SELECT 
  id,
  suggested_title,
  status,
  user_id,
  created_at
FROM article_previews 
WHERE status = 'pending'
LIMIT 5;

-- 5. Check if there are any issues with the approval_audit_log table
SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns 
WHERE table_name = 'approval_audit_log'
ORDER BY ordinal_position;

-- 6. Test the function with a real preview (replace with actual preview ID)
-- SELECT approve_preview_unified(
--   'your-preview-id-here'::uuid,
--   '543ee13b-2aee-46c0-bfde-c3ec127f6af0'::uuid,
--   'test',
--   'test-session'
-- );

-- 7. Check for any recent errors in the audit log
SELECT 
  id,
  preview_id,
  user_id,
  approval_method,
  processing_started_at,
  processing_completed_at,
  success,
  error_message
FROM approval_audit_log 
ORDER BY processing_started_at DESC 
LIMIT 10;

-- 8. Fix any missing RLS policies on processing_events
DO $$
BEGIN
  -- Drop existing policies if they exist
  DROP POLICY IF EXISTS "Users can view their own processing events" ON processing_events;
  DROP POLICY IF EXISTS "Users can create their own processing events" ON processing_events;
  DROP POLICY IF EXISTS "Users can update their own processing events" ON processing_events;
  DROP POLICY IF EXISTS "Users can delete their own processing events" ON processing_events;
  
  -- Create new policies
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
  
  RAISE NOTICE 'RLS policies for processing_events have been updated';
END $$;

-- 9. Ensure processing_events table has the correct structure
ALTER TABLE processing_events 
ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id);

-- 10. Create index if it doesn't exist
CREATE INDEX IF NOT EXISTS idx_processing_events_user_id 
ON processing_events(user_id);

-- 11. Check for any orphaned processing events
SELECT 
  COUNT(*) as orphaned_events
FROM processing_events pe
LEFT JOIN auth.users u ON pe.user_id = u.id
WHERE u.id IS NULL;

-- 12. Clean up orphaned processing events
DELETE FROM processing_events 
WHERE user_id NOT IN (SELECT id FROM auth.users);

RAISE NOTICE 'Approval system diagnostic complete'; 