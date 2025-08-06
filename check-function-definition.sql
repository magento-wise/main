-- Check the exact definition of the approve_preview_safely function
-- Run this in your Supabase SQL Editor

-- Get the function definition
SELECT 
  'Function Definition' as check_type,
  routine_name,
  routine_definition
FROM information_schema.routines 
WHERE routine_name = 'approve_preview_safely'
  AND routine_schema = 'public';

-- Check the function parameters
SELECT 
  'Function Parameters' as check_type,
  parameter_name,
  parameter_mode,
  data_type,
  parameter_default
FROM information_schema.parameters 
WHERE specific_name LIKE '%approve_preview_safely%'
  AND specific_schema = 'public'
ORDER BY ordinal_position;

-- Test the function with a dummy ID to see the error
SELECT 
  'Function Test' as check_type,
  approve_preview_safely('00000000-0000-0000-0000-000000000000') as test_result; 