-- 🧪 MANUAL YOUTUBE MONITORING TEST
-- This script will manually trigger the YouTube monitoring to create new suggestions

-- 1. First, let's check what YouTube channels we have
SELECT 
  id,
  channel_name,
  channel_id,
  is_active,
  user_id,
  customer_id,
  created_at,
  last_scan_at
FROM youtube_channels 
WHERE is_active = true
ORDER BY created_at DESC;

-- 2. Check if there are any recent videos that should be processed
SELECT 
  COUNT(*) as total_videos,
  COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_videos,
  COUNT(CASE WHEN status = 'processed' THEN 1 END) as processed_videos,
  MIN(created_at) as oldest_video,
  MAX(created_at) as newest_video
FROM youtube_org_videos 
WHERE created_at > NOW() - INTERVAL '7 days';

-- 3. Manually trigger the YouTube monitoring Edge Function
SELECT net.http_post(
  url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/schedule-youtube-monitor',
  headers := jsonb_build_object(
    'Content-Type', 'application/json',
    'Authorization', 'Bearer ' || current_setting('request.header.apikey', true)
  ),
  body := jsonb_build_object(
    'trigger', 'manual-test',
    'force_scan', true,
    'scan_all_channels', true
  )
);

-- 4. Wait a moment and then check if new article previews were created
-- (Run this query after a few minutes)
SELECT 
  id,
  suggested_title,
  status,
  channel_name,
  video_title,
  created_at
FROM article_previews 
WHERE created_at > NOW() - INTERVAL '1 hour'
ORDER BY created_at DESC
LIMIT 10;

-- 5. Check the total count of article previews by status
SELECT 
  status,
  COUNT(*) as count,
  MIN(created_at) as oldest,
  MAX(created_at) as newest
FROM article_previews 
GROUP BY status
ORDER BY status;

-- 6. Check if there are any pending videos that should create previews
SELECT 
  yov.id,
  yov.video_id,
  yov.status,
  yov.created_at,
  yc.channel_name
FROM youtube_org_videos yov
LEFT JOIN youtube_channels yc ON yc.channel_id = yov.channel_id
WHERE yov.status = 'pending' 
  AND yov.created_at > NOW() - INTERVAL '24 hours'
ORDER BY yov.created_at DESC
LIMIT 10;
