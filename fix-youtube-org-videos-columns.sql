-- 🔧 FIX YOUTUBE_ORG_VIDEOS COLUMN ISSUE
-- This script checks the actual columns and fixes the query

-- 1. Check what columns actually exist in youtube_org_videos
SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns 
WHERE table_name = 'youtube_org_videos' 
ORDER BY ordinal_position;

-- 2. Check what data exists in youtube_org_videos
SELECT 
  COUNT(*) as total_videos,
  COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_videos,
  COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_videos,
  COUNT(CASE WHEN status = 'error' THEN 1 END) as error_videos
FROM youtube_org_videos;

-- 3. Check a few sample records to see the structure
SELECT 
  id,
  video_id,
  status,
  metadata,
  created_at,
  last_processed_at
FROM youtube_org_videos 
LIMIT 3;

-- 4. Check if there's a user_id or org_id column instead of customer_id
SELECT 
  column_name
FROM information_schema.columns 
WHERE table_name = 'youtube_org_videos' 
  AND column_name LIKE '%user%' OR column_name LIKE '%org%' OR column_name LIKE '%customer%';
