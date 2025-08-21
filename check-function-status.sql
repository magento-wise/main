-- Check the current status of the approve_preview_unified function
-- This will help us understand what's wrong with the approval process

-- 1. Check if the function exists
SELECT 
  routine_name,
  routine_type,
  data_type as return_type
FROM information_schema.routines 
WHERE routine_schema = 'public' 
  AND routine_name = 'approve_preview_unified';

-- 2. Check the function parameters
SELECT 
  parameter_name,
  data_type,
  parameter_default,
  ordinal_position
FROM information_schema.parameters 
WHERE specific_schema = 'public' 
  AND specific_name = 'approve_preview_unified'
ORDER BY ordinal_position;

-- 3. Check if the approval_audit_log table exists
SELECT 
  table_name,
  column_name,
  data_type
FROM information_schema.columns 
WHERE table_schema = 'public' 
  AND table_name = 'approval_audit_log'
ORDER BY ordinal_position;

-- 4. Check for any pending previews
SELECT 
  id,
  suggested_title,
  status,
  user_id,
  created_at
FROM article_previews 
WHERE status = 'pending'
LIMIT 5;

-- 5. Check if there are any processing locks
SELECT 
  id,
  suggested_title,
  status,
  processing_lock_id,
  processing_started_at,
  last_processing_error
FROM article_previews 
WHERE processing_lock_id IS NOT NULL
  OR last_processing_error IS NOT NULL
LIMIT 5;

-- 6. Test the function with a dummy call (should fail but show the error)
-- SELECT approve_preview_unified(
--   '00000000-0000-0000-0000-000000000000'::uuid,
--   '00000000-0000-0000-0000-000000000000'::uuid,
--   'test',
--   NULL,
--   false,
--   'normal'
-- ); 