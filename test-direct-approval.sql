-- Direct test of the approval function
-- Run this in your database to test the function directly

-- First, let's see what approval functions exist
SELECT 
    routine_name,
    routine_type,
    data_type,
    routine_definition
FROM information_schema.routines 
WHERE routine_name LIKE '%approve%' 
    AND routine_schema = 'public';

-- Check the specific function signature
SELECT 
    p.proname as function_name,
    pg_get_function_arguments(p.oid) as arguments,
    pg_get_function_result(p.oid) as return_type
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public' 
    AND p.proname = 'approve_preview_unified';

-- Test with a dummy call to see the exact error
-- (This will fail but show us the expected signature)
SELECT public.approve_preview_unified(
    '00000000-0000-0000-0000-000000000000'::uuid,
    'test',
    'test_session'
);