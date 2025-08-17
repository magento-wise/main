-- Trigger New Suggestions from YouTube Channels (Last 30 Days)
-- This script will force a fresh scan of your YouTube channels for the last 30 days

-- 1. First, let's check your current YouTube channels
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

-- 4. Create a function to manually trigger the YouTube monitor
CREATE OR REPLACE FUNCTION trigger_youtube_monitor_manual()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  result JSON;
BEGIN
  -- Call the YouTube monitor edge function
  PERFORM net.http_post(
    url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/schedule-youtube-monitor',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key', true)
    ),
    body := jsonb_build_object(
      'scheduled', false,
      'trigger', 'manual_30_days',
      'user_id', '65517b9b-945c-4a94-8f99-e6bc2f57f511'  -- Replace with your user_id
    )
  );
  
  result := json_build_object(
    'success', true,
    'message', 'YouTube monitor triggered for last 30 days scan',
    'timestamp', NOW()
  );
  
  RETURN result;
END;
$$;

-- 5. Create a function to check for new videos from last 30 days
CREATE OR REPLACE FUNCTION check_recent_videos_30_days()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  channel_record RECORD;
  total_videos INTEGER := 0;
  new_previews INTEGER := 0;
  result JSON;
BEGIN
  -- Loop through user's channels
  FOR channel_record IN 
    SELECT channel_id, channel_name
    FROM youtube_channels
    WHERE user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511'  -- Replace with your user_id
      AND active_status = true
  LOOP
    -- Check if videos from this channel exist in youtube_org_videos
    SELECT COUNT(*) INTO total_videos
    FROM youtube_org_videos
    WHERE channel_id = channel_record.channel_id
      AND published_at > NOW() - INTERVAL '30 days';
    
    -- Check if article previews exist for these videos
    SELECT COUNT(*) INTO new_previews
    FROM youtube_org_videos v
    LEFT JOIN article_previews p ON v.video_id = p.video_id
    WHERE v.channel_id = channel_record.channel_id
      AND v.published_at > NOW() - INTERVAL '30 days'
      AND p.id IS NULL;  -- No preview exists
    
    RAISE NOTICE 'Channel %: % total videos, % need previews', 
      channel_record.channel_name, total_videos, new_previews;
  END LOOP;
  
  result := json_build_object(
    'success', true,
    'message', 'Recent videos analysis completed',
    'timestamp', NOW()
  );
  
  RETURN result;
END;
$$;

-- 6. Execute the manual trigger
SELECT trigger_youtube_monitor_manual();

-- 7. Check recent videos that need previews
SELECT check_recent_videos_30_days();

-- 8. Show current article previews from last 30 days
SELECT 'CURRENT PREVIEWS (LAST 30 DAYS)' as check_type,
       COUNT(*) as total_previews,
       COUNT(*) FILTER (WHERE status = 'pending') as pending_previews,
       COUNT(*) FILTER (WHERE status = 'approved') as approved_previews,
       COUNT(*) FILTER (WHERE status = 'rejected') as rejected_previews
FROM article_previews ap
JOIN youtube_org_videos v ON ap.video_id = v.video_id
WHERE ap.user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511'  -- Replace with your user_id
  AND v.published_at > NOW() - INTERVAL '30 days';

-- 9. Show videos from last 30 days that don't have previews yet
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
