-- Debug the approval function status
-- Check what function is currently active and what it contains

-- 1. Check if the function exists
SELECT 
  routine_name,
  routine_type,
  created,
  last_altered
FROM information_schema.routines 
WHERE routine_name = 'approve_preview_standalone'
AND routine_schema = 'public';

-- 2. Check the function definition to see if it still has video_title
SELECT 
  pg_get_functiondef(oid) as function_definition
FROM pg_proc 
WHERE proname = 'approve_preview_standalone';

-- 3. Check if there are multiple versions of the function
SELECT 
  proname,
  prosrc
FROM pg_proc 
WHERE proname LIKE '%approve%';

-- 4. Check the articles table structure to confirm what columns exist
SELECT 
  column_name,
  data_type
FROM information_schema.columns 
WHERE table_name = 'articles' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- 5. Test the function with a dummy call to see the exact error
-- (This will help us see exactly where the error occurs)
SELECT 'Function debug completed' as status;
