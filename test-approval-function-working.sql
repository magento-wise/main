-- Test if the approve_preview_standalone function is working
-- This will help us verify the function exists and has the correct signature

-- 1. Check if the function exists
SELECT 
  routine_name,
  routine_type,
  data_type,
  parameter_name,
  parameter_mode,
  parameter_default
FROM information_schema.routines r
LEFT JOIN information_schema.parameters p ON r.specific_name = p.specific_name
WHERE r.routine_name = 'approve_preview_standalone'
AND r.routine_schema = 'public'
ORDER BY p.ordinal_position;

-- 2. Check the function definition
SELECT 
  pg_get_functiondef(oid) as function_definition
FROM pg_proc 
WHERE proname = 'approve_preview_standalone';

-- 3. Test the function signature (this should not error)
SELECT 
  'Function exists and has correct signature' as status,
  proname as function_name,
  proargnames as parameter_names,
  proargtypes as parameter_types
FROM pg_proc 
WHERE proname = 'approve_preview_standalone';

-- 4. Check if there are any previews to test with
SELECT 
  COUNT(*) as total_previews,
  COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_previews,
  COUNT(CASE WHEN status = 'approved' THEN 1 END) as approved_previews
FROM article_previews;

-- 5. Show a sample preview ID for testing
SELECT 
  id as preview_id,
  suggested_title,
  status,
  created_at
FROM article_previews 
WHERE status = 'pending'
LIMIT 1;
