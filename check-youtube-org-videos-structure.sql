-- Check youtube_org_videos table structure
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'youtube_org_videos'
ORDER BY ordinal_position;

-- Check if there are any date/time columns
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'youtube_org_videos'
  AND data_type IN ('timestamp', 'timestamp with time zone', 'date', 'time')
ORDER BY ordinal_position;

-- Check sample data to see what columns exist
SELECT *
FROM youtube_org_videos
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
