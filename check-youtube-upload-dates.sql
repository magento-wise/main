-- Check the current state of youtube_upload_date data
-- This will help us understand why some videos show "Not available"

-- 1. Check how many previews have youtube_upload_date vs null
SELECT 
  COUNT(*) as total_previews,
  COUNT(youtube_upload_date) as with_upload_date,
  COUNT(*) - COUNT(youtube_upload_date) as missing_upload_date,
  ROUND(COUNT(youtube_upload_date) * 100.0 / COUNT(*), 2) as percentage_with_date
FROM article_previews 
WHERE status = 'pending';

-- 2. Show some examples of previews with and without upload dates
SELECT 
  id,
  video_title,
  channel_name,
  youtube_upload_date,
  youtube_data_fetched_at,
  created_at,
  status
FROM article_previews 
WHERE status = 'pending'
ORDER BY created_at DESC
LIMIT 10;

-- 3. Check if there are any patterns in missing data
SELECT 
  channel_name,
  COUNT(*) as total_videos,
  COUNT(youtube_upload_date) as with_upload_date,
  COUNT(*) - COUNT(youtube_upload_date) as missing_upload_date
FROM article_previews 
WHERE status = 'pending'
GROUP BY channel_name
ORDER BY missing_upload_date DESC
LIMIT 10;

-- 4. Check if youtube_data_fetched_at correlates with having upload date
SELECT 
  youtube_data_fetched_at IS NOT NULL as data_fetched,
  COUNT(*) as total,
  COUNT(youtube_upload_date) as with_upload_date,
  COUNT(*) - COUNT(youtube_upload_date) as missing_upload_date
FROM article_previews 
WHERE status = 'pending'
GROUP BY youtube_data_fetched_at IS NOT NULL; 