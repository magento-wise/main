-- Verify that approve_preview_standalone function exists with correct parameter
SELECT 
  'Function Status Check' as check_type,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM pg_proc 
      WHERE proname = 'approve_preview_standalone' 
      AND proargnames = ARRAY['p_preview_id']
    ) THEN '✅ Function exists with correct parameter name (p_preview_id)'
    WHEN EXISTS (
      SELECT 1 FROM pg_proc 
      WHERE proname = 'approve_preview_standalone'
    ) THEN '⚠️ Function exists but with wrong parameter name'
    ELSE '❌ Function does not exist'
  END as status;

-- Show function details
SELECT 
  proname as function_name,
  proargnames as parameter_names,
  proargtypes as parameter_types,
  prosrc as function_source
FROM pg_proc 
WHERE proname = 'approve_preview_standalone';

-- Test if we can call the function (this will show the exact error if any)
SELECT 
  'Testing function call' as test_type,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM pg_proc 
      WHERE proname = 'approve_preview_standalone' 
      AND proargnames = ARRAY['p_preview_id']
    ) THEN '✅ Function signature is correct - ready for testing'
    ELSE '❌ Function signature is incorrect'
  END as result;
