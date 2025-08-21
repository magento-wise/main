-- Test different approval functions to see which one works
-- Run this in your Supabase SQL Editor

-- First, let's find a recent pending preview to test with
SELECT 
  'Available Preview for Testing' as test_type,
  id,
  suggested_title,
  status,
  created_at
FROM article_previews 
WHERE status = 'pending'
  AND created_at > NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC
LIMIT 1;

-- Test the approve_preview_safely function (the one we're trying to use)
-- Replace 'YOUR_PREVIEW_ID_HERE' with an actual preview ID from above
SELECT 
  'Testing approve_preview_safely' as test_type,
  approve_preview_safely('YOUR_PREVIEW_ID_HERE') as result;

-- Test the approve_preview_standalone function
SELECT 
  'Testing approve_preview_standalone' as test_type,
  approve_preview_standalone('YOUR_PREVIEW_ID_HERE') as result;

-- Test the approve_preview_unified function
SELECT 
  'Testing approve_preview_unified' as test_type,
  approve_preview_unified('YOUR_PREVIEW_ID_HERE') as result;

-- Test the manual_approve_preview function
SELECT 
  'Testing manual_approve_preview' as test_type,
  manual_approve_preview('YOUR_PREVIEW_ID_HERE') as result;

-- Check the function signatures to understand what parameters they expect
SELECT 
  'Function Signatures' as test_type,
  routine_name,
  routine_definition
FROM information_schema.routines 
WHERE routine_name LIKE '%approve%'
  AND routine_schema = 'public'
  AND routine_type = 'FUNCTION'; 