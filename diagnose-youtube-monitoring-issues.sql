-- Comprehensive YouTube Monitoring Issues Diagnostic
-- Run this to check the current state of all 3 critical issues

-- 1. Check if youtube-monitor function is actually being called
SELECT 
  'YouTube Monitor Function Status' as check_type,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM cron.job 
      WHERE command LIKE '%youtube-monitor%' 
      AND active = true
    ) THEN '✅ Cron jobs configured for youtube-monitor'
    ELSE '❌ No active cron jobs for youtube-monitor'
  END as status,
  COUNT(*) as count
FROM cron.job 
WHERE command LIKE '%youtube-monitor%';

-- 2. Check recent cron job runs
SELECT 
  'Recent Cron Job Activity' as check_type,
  jobid,
  schedule,
  active,
  CASE 
    WHEN command LIKE '%youtube-monitor%' THEN 'youtube-monitor'
    WHEN command LIKE '%schedule-youtube-monitor%' THEN 'schedule-youtube-monitor'
    ELSE 'other'
  END as function_type,
  CASE 
    WHEN active = true THEN '✅ Active'
    ELSE '❌ Inactive'
  END as status
FROM cron.job 
WHERE command LIKE '%youtube%'
ORDER BY jobid;

-- 3. Check for stuck videos in youtube_org_videos
SELECT 
  'Stuck Videos Analysis' as check_type,
  COUNT(*) as total_videos,
  COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_videos,
  COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_videos,
  COUNT(CASE WHEN status = 'error' THEN 1 END) as error_videos,
  COUNT(CASE WHEN status = 'processing' THEN 1 END) as processing_videos,
  MIN(created_at) as oldest_video,
  MAX(created_at) as newest_video
FROM youtube_org_videos;

-- 4. Check transcript availability
SELECT 
  'Transcript Availability' as check_type,
  COUNT(DISTINCT v.video_id) as total_videos,
  COUNT(DISTINCT t.video_id) as videos_with_transcripts,
  COUNT(DISTINCT v.video_id) - COUNT(DISTINCT t.video_id) as videos_without_transcripts,
  ROUND(
    (COUNT(DISTINCT t.video_id)::float / COUNT(DISTINCT v.video_id)::float) * 100, 2
  ) as transcript_coverage_percent
FROM youtube_org_videos v
LEFT JOIN youtube_transcript_master t ON v.video_id = t.video_id;

-- 5. Check recent article_previews generation
SELECT 
  'Recent Article Previews' as check_type,
  COUNT(*) as total_previews,
  COUNT(CASE WHEN created_at >= NOW() - INTERVAL '24 hours' THEN 1 END) as last_24h,
  COUNT(CASE WHEN created_at >= NOW() - INTERVAL '7 days' THEN 1 END) as last_7_days,
  COUNT(CASE WHEN created_at >= NOW() - INTERVAL '30 days' THEN 1 END) as last_30_days,
  MAX(created_at) as latest_preview
FROM article_previews;

-- 6. Check for processing errors
SELECT 
  'Processing Errors' as check_type,
  COUNT(*) as total_errors,
  COUNT(CASE WHEN created_at >= NOW() - INTERVAL '24 hours' THEN 1 END) as last_24h_errors,
  COUNT(CASE WHEN created_at >= NOW() - INTERVAL '7 days' THEN 1 END) as last_7_days_errors,
  error_type,
  COUNT(*) as error_count
FROM processing_errors 
WHERE created_at >= NOW() - INTERVAL '30 days'
GROUP BY error_type
ORDER BY error_count DESC;

-- 7. Check YouTube API key status
SELECT 
  'YouTube API Keys' as check_type,
  COUNT(*) as total_keys,
  COUNT(CASE WHEN is_active = true THEN 1 END) as active_keys,
  COUNT(CASE WHEN is_active = false THEN 1 END) as inactive_keys,
  COUNT(CASE WHEN daily_quota_used >= daily_quota_limit * 0.8 THEN 1 END) as near_limit_keys
FROM youtube_api_keys;

-- 8. Check for videos that should be processed but aren't
SELECT 
  'Videos Needing Processing' as check_type,
  v.video_id,
  v.status,
  v.created_at,
  CASE WHEN t.video_id IS NOT NULL THEN 'Has Transcript' ELSE 'No Transcript' END as transcript_status,
  CASE WHEN ap.preview_id IS NOT NULL THEN 'Has Preview' ELSE 'No Preview' END as preview_status
FROM youtube_org_videos v
LEFT JOIN youtube_transcript_master t ON v.video_id = t.video_id
LEFT JOIN article_previews ap ON v.video_id = ap.video_id
WHERE v.status = 'pending'
  AND v.created_at <= NOW() - INTERVAL '1 hour'  -- Videos older than 1 hour
ORDER BY v.created_at ASC
LIMIT 10;

-- 9. Summary of critical issues
SELECT 
  'CRITICAL ISSUES SUMMARY' as check_type,
  CASE 
    WHEN (SELECT COUNT(*) FROM youtube_org_videos WHERE status = 'pending') > 0 
    THEN '❌ PENDING VIDEOS STUCK'
    ELSE '✅ No pending videos'
  END as pending_videos_issue,
  
  CASE 
    WHEN (SELECT COUNT(*) FROM youtube_org_videos v 
          LEFT JOIN youtube_transcript_master t ON v.video_id = t.video_id 
          WHERE v.status = 'pending' AND t.video_id IS NULL) > 0
    THEN '❌ VIDEOS WITHOUT TRANSCRIPTS'
    ELSE '✅ All pending videos have transcripts'
  END as transcript_issue,
  
  CASE 
    WHEN (SELECT COUNT(*) FROM cron.job WHERE command LIKE '%youtube-monitor%' AND active = true) > 0
    THEN '✅ YouTube monitor cron jobs active'
    ELSE '❌ NO YOUTUBE MONITOR CRON JOBS'
  END as cron_job_issue;
