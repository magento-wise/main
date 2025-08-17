-- 🔍 CHECK YOUTUBE_ORG_VIDEOS TABLE STRUCTURE
-- This script will show us exactly what columns exist in the table

-- Check the actual structure of youtube_org_videos table
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns 
WHERE table_name = 'youtube_org_videos' 
  AND table_schema = 'public'
ORDER BY ordinal_position;

-- Check sample data to see what columns exist
SELECT 
  *
FROM youtube_org_videos 
WHERE created_by_user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511'
LIMIT 1;

-- 2. Check if there are any constraints or indexes
SELECT 
  conname as constraint_name,
  contype as constraint_type,
  pg_get_constraintdef(oid) as constraint_definition
FROM pg_constraint 
WHERE conrelid = 'youtube_org_videos'::regclass;

-- 3. Check a few sample records to see the actual data structure
SELECT 
  id,
  video_id,
  status,
  created_at,
  last_processed_at
FROM youtube_org_videos 
LIMIT 3;

-- 4. Check if there are any user_id or customer_id columns
SELECT 
  column_name,
  data_type
FROM information_schema.columns 
WHERE table_name = 'youtube_org_videos' 
  AND (column_name LIKE '%user%' OR column_name LIKE '%customer%' OR column_name LIKE '%org%');

-- 5. Count total records
SELECT COUNT(*) as total_videos FROM youtube_org_videos;

-- 6. Check status distribution
SELECT 
  status,
  COUNT(*) as count
FROM youtube_org_videos 
GROUP BY status 
ORDER BY count DESC;
