-- Get Full List of YouTube Channels for miron@it-guru.co.il
-- This query retrieves all YouTube channels associated with the specified user

-- First, get the user_id for miron@it-guru.co.il
WITH user_info AS (
  SELECT id as user_id, email, full_name
  FROM auth.users 
  WHERE email = 'miron@it-guru.co.il'
)

-- Get all YouTube channels for this user
SELECT 
  'USER INFO' as info_type,
  u.email,
  u.full_name,
  u.user_id
FROM user_info u

UNION ALL

SELECT 
  'CHANNEL DATA' as info_type,
  yc.channel_name,
  yc.channel_title,
  yc.id::text
FROM user_info u
JOIN youtube_channels yc ON u.user_id = yc.user_id
ORDER BY yc.created_at DESC;

-- Alternative: Get detailed channel information
SELECT 
  yc.id,
  yc.channel_name,
  yc.channel_title,
  yc.channel_id,
  yc.subscriber_count,
  yc.video_count,
  yc.active_status,
  yc.last_checked_at,
  yc.created_at,
  yc.updated_at,
  yc.metadata,
  CASE 
    WHEN yc.active_status = true THEN '✅ Active'
    ELSE '❌ Inactive'
  END as status_display
FROM auth.users u
JOIN youtube_channels yc ON u.id = yc.user_id
WHERE u.email = 'miron@it-guru.co.il'
ORDER BY yc.created_at DESC;

-- Get channel statistics summary
SELECT 
  'CHANNEL SUMMARY' as summary_type,
  COUNT(*) as total_channels,
  COUNT(CASE WHEN active_status = true THEN 1 END) as active_channels,
  COUNT(CASE WHEN active_status = false THEN 1 END) as inactive_channels,
  SUM(COALESCE(subscriber_count, 0)) as total_subscribers,
  SUM(COALESCE(video_count, 0)) as total_videos,
  MAX(last_checked_at) as last_check_time
FROM auth.users u
JOIN youtube_channels yc ON u.id = yc.user_id
WHERE u.email = 'miron@it-guru.co.il';

-- Get channels with recent activity
SELECT 
  'RECENT ACTIVITY' as activity_type,
  yc.channel_name,
  yc.channel_title,
  yc.last_checked_at,
  yc.active_status,
  CASE 
    WHEN yc.last_checked_at IS NULL THEN 'Never checked'
    WHEN yc.last_checked_at > NOW() - INTERVAL '24 hours' THEN 'Checked today'
    WHEN yc.last_checked_at > NOW() - INTERVAL '7 days' THEN 'Checked this week'
    ELSE 'Checked ' || EXTRACT(DAY FROM NOW() - yc.last_checked_at) || ' days ago'
  END as last_check_status
FROM auth.users u
JOIN youtube_channels yc ON u.id = yc.user_id
WHERE u.email = 'miron@it-guru.co.il'
ORDER BY yc.last_checked_at DESC NULLS LAST;
