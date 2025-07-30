-- Check for existing article previews for the problematic video
SELECT 
  id,
  video_id,
  video_title,
  video_duration,
  suggested_title,
  status,
  created_at,
  channel_name
FROM article_previews 
WHERE video_id = '9hKLMoSYz6k'
ORDER BY created_at DESC;

-- Also check the videos table
SELECT 
  id,
  video_id,
  title,
  duration,
  channel_name,
  created_at
FROM videos 
WHERE video_id = '9hKLMoSYz6k';

-- Check current duration settings
SELECT 
  setting_key,
  setting_value,
  description
FROM system_controls 
WHERE setting_key LIKE 'youtube_%duration%'
ORDER BY setting_key;

-- Check youtube_duration_settings table
SELECT * FROM youtube_duration_settings LIMIT 1; 