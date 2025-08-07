-- Check the status of missing article previews
-- Run this in your Supabase SQL Editor

-- 1. Check table structure to see what columns exist
SELECT 
  'article_previews table structure:' as info,
  column_name, 
  data_type, 
  is_nullable,
  column_default
FROM information_schema.columns 
WHERE table_name = 'article_previews' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- 2. Count total previews for your user
SELECT 
  'Total previews for user:' as info,
  COUNT(*) as total_count
FROM article_previews 
WHERE user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511';

-- 3. Show recent previews with all available columns
SELECT 
  'Recent previews:' as info,
  id,
  suggested_title,
  created_at,
  user_id,
  -- Only select columns that might exist
  CASE WHEN EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'article_previews' 
    AND column_name = 'status'
  ) THEN 'status column exists' ELSE 'status column missing' END as status_check,
  
  CASE WHEN EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'article_previews' 
    AND column_name = 'processed_at'
  ) THEN 'processed_at column exists' ELSE 'processed_at column missing' END as processed_at_check,
  
  CASE WHEN EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'article_previews' 
    AND column_name = 'article_id'
  ) THEN 'article_id column exists' ELSE 'article_id column missing' END as article_id_check
FROM article_previews 
WHERE user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511'
ORDER BY created_at DESC 
LIMIT 5;

-- 4. If status column still exists, show status breakdown
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'article_previews' 
    AND column_name = 'status'
  ) THEN
    RAISE NOTICE 'Status column exists - showing status breakdown';
    -- This will only run if status column exists
  ELSE
    RAISE NOTICE 'Status column does not exist (expected after cleanup)';
  END IF;
END $$;

-- 5. Check if cleanup was run (look for missing columns)
SELECT 
  'Cleanup status:' as info,
  CASE WHEN EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'article_previews' 
    AND column_name = 'status'
  ) THEN 'OLD SYSTEM - status column still exists' 
  ELSE 'NEW SYSTEM - status column removed' END as cleanup_status;

-- 6. Show sample data with dynamic column selection
SELECT 
  id,
  suggested_title,
  created_at,
  user_id
FROM article_previews 
WHERE user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511'
ORDER BY created_at DESC 
LIMIT 10;