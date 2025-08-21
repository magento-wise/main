-- 🔍 DEBUG YOUTUBE_ORG_VIDEOS DATA
-- This script will help us understand what data is in the table and why the user filter isn't working

-- 1. Check what user IDs are actually in the table
SELECT 
  created_by_user_id,
  COUNT(*) as video_count
FROM youtube_org_videos 
GROUP BY created_by_user_id
ORDER BY video_count DESC;

-- 2. Check what organization IDs are in the table
SELECT 
  organization_id,
  COUNT(*) as video_count
FROM youtube_org_videos 
GROUP BY organization_id
ORDER BY video_count DESC;

-- 3. Check a few sample records to see the actual data
SELECT 
  id,
  video_id,
  status,
  created_by_user_id,
  organization_id,
  created_at,
  metadata->>'title' as video_title
FROM youtube_org_videos 
LIMIT 5;

-- 4. Check if there are any NULL created_by_user_id values
SELECT 
  COUNT(*) as null_user_count,
  COUNT(CASE WHEN created_by_user_id IS NULL THEN 1 END) as null_user_ids
FROM youtube_org_videos;

-- 5. Get your user ID to check against
SELECT 
  id as user_id,
  email,
  created_at
FROM auth.users 
WHERE email = 'yacov@ygl.co.il'
LIMIT 1;

-- 6. Check if any videos match your user ID
SELECT 
  COUNT(*) as videos_for_your_user
FROM youtube_org_videos 
WHERE created_by_user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511';

-- 7. Check if videos are using organization_id instead
SELECT 
  COUNT(*) as videos_for_your_org
FROM youtube_org_videos 
WHERE organization_id = '543ee13b-2aee-46c0-bfde-c3ec127f6af0';
