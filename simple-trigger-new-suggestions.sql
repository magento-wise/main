-- Simple Trigger New Suggestions (Last 30 Days)
-- Run this in your Supabase SQL Editor

-- 1. Check your current YouTube channels
SELECT 'CURRENT YOUTUBE CHANNELS' as check_type,
       channel_name,
       channel_id,
       active_status,
       last_checked_at,
       monitoring_enabled
FROM youtube_channels
WHERE user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511'  -- Replace with your user_id
ORDER BY created_at DESC;

-- 2. Reset the last_checked_at to force a fresh scan
UPDATE youtube_channels
SET last_checked_at = NOW() - INTERVAL '31 days',  -- Force scan of last 30 days
    last_video_processed = NULL,  -- Reset last processed video
    updated_at = NOW()
WHERE user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511'  -- Replace with your user_id
  AND active_status = true;

-- 3. Check how many channels were reset
SELECT 'CHANNELS RESET FOR FRESH SCAN' as status,
       COUNT(*) as channels_reset
FROM youtube_channels
WHERE user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511'  -- Replace with your user_id
  AND active_status = true
  AND last_checked_at < NOW() - INTERVAL '30 days';

-- 4. Show current article previews from last 30 days
SELECT 'CURRENT PREVIEWS (LAST 30 DAYS)' as check_type,
       COUNT(*) as total_previews,
       COUNT(*) FILTER (WHERE ap.status = 'pending') as pending_previews,
       COUNT(*) FILTER (WHERE ap.status = 'approved') as approved_previews,
       COUNT(*) FILTER (WHERE ap.status = 'rejected') as rejected_previews
FROM article_previews ap
JOIN youtube_org_videos v ON ap.video_id = v.video_id
WHERE ap.user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511'  -- Replace with your user_id
  AND v.published_at > NOW() - INTERVAL '30 days';

-- 5. Show videos from last 30 days that don't have previews yet
SELECT 'VIDEOS NEEDING PREVIEWS (LAST 30 DAYS)' as check_type,
       v.video_id,
       v.title,
       v.channel_id,
       v.published_at,
       v.view_count
FROM youtube_org_videos v
LEFT JOIN article_previews p ON v.video_id = p.video_id
WHERE v.user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511'  -- Replace with your user_id
  AND v.published_at > NOW() - INTERVAL '30 days'
  AND p.id IS NULL  -- No preview exists
ORDER BY v.published_at DESC
LIMIT 10;
