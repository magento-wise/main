-- Check cron job status and YouTube monitoring activity

-- 1. Check recent cron job runs
SELECT 
  jobid,
  job_pid,
  database,
  username,
  command,
  start_time,
  end_time,
  total_runtime,
  return_message
FROM cron.job_run_details 
WHERE start_time > NOW() - INTERVAL '24 hours'
ORDER BY start_time DESC
LIMIT 10;

-- 2. Check active cron jobs
SELECT 
  jobid,
  schedule,
  command,
  active,
  last_run,
  next_run
FROM cron.job 
WHERE active = true
ORDER BY jobid;

-- 3. Check recent article previews (last 24 hours)
SELECT 
  id,
  suggested_title,
  status,
  created_at,
  video_id,
  channel_name
FROM article_previews 
WHERE created_at > NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC
LIMIT 10;

-- 4. Check YouTube video monitoring activity
SELECT 
  id,
  video_id,
  channel_id,
  status,
  created_at,
  last_processed_at
FROM youtube_org_videos 
WHERE created_at > NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC
LIMIT 10;

-- 5. Check if there are any YouTube monitoring errors
SELECT 
  id,
  video_id,
  last_error_message,
  retry_count,
  created_at
FROM youtube_org_videos 
WHERE last_error_message IS NOT NULL
  AND created_at > NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC
LIMIT 5;
