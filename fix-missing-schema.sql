-- Fix Missing Database Schema and Functions
-- This script addresses all the missing columns, tables, and functions

-- 1. Add missing columns to youtube_channels table
ALTER TABLE youtube_channels 
ADD COLUMN IF NOT EXISTS scan_completed_at timestamptz,
ADD COLUMN IF NOT EXISTS last_scanned_at timestamptz,
ADD COLUMN IF NOT EXISTS scan_started_at timestamptz;

-- 2. Create the missing get_youtube_monitoring_status function
CREATE OR REPLACE FUNCTION public.get_youtube_monitoring_status()
RETURNS json
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT json_build_object(
    'total_videos', (SELECT COUNT(*) FROM youtube_org_videos),
    'pending_videos', (SELECT COUNT(*) FROM youtube_org_videos WHERE status = 'pending'),
    'completed_videos', (SELECT COUNT(*) FROM youtube_org_videos WHERE status = 'completed'),
    'error_videos', (SELECT COUNT(*) FROM youtube_org_videos WHERE status = 'error'),
    'videos_with_transcripts', (
      SELECT COUNT(DISTINCT v.video_id) 
      FROM youtube_org_videos v 
      JOIN youtube_transcript_master t ON v.video_id = t.video_id
    ),
    'videos_without_transcripts', (
      SELECT COUNT(DISTINCT v.video_id) 
      FROM youtube_org_videos v 
      LEFT JOIN youtube_transcript_master t ON v.video_id = t.video_id
      WHERE t.video_id IS NULL
    ),
    'recent_article_previews', (
      SELECT COUNT(*) 
      FROM article_previews 
      WHERE created_at >= NOW() - INTERVAL '24 hours'
    ),
    'cron_jobs_active', (
      SELECT COUNT(*) 
      FROM cron.job 
      WHERE command LIKE '%youtube%' AND active = true
    ),
    'last_processing_activity', (
      SELECT MAX(last_processed_at) 
      FROM youtube_org_videos 
      WHERE last_processed_at IS NOT NULL
    ),
    'system_health', CASE 
      WHEN (SELECT COUNT(*) FROM youtube_org_videos WHERE status = 'pending') > 50 
      THEN 'critical'
      WHEN (SELECT COUNT(*) FROM youtube_org_videos WHERE status = 'pending') > 10 
      THEN 'warning'
      ELSE 'healthy'
    END
  );
$$;

-- 3. Grant execute permission
GRANT EXECUTE ON FUNCTION public.get_youtube_monitoring_status() TO authenticated;

-- 4. Create the missing get_all_cron_jobs_with_last_run function
CREATE OR REPLACE FUNCTION public.get_all_cron_jobs_with_last_run()
RETURNS TABLE (
  jobid bigint,
  schedule text,
  active boolean,
  command text,
  last_run timestamptz,
  job_type text,
  status text
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    j.jobid,
    j.schedule,
    j.active,
    j.command,
    j.last_run,
    CASE 
      WHEN j.command LIKE '%youtube-monitor%' THEN 'YouTube Monitor'
      WHEN j.command LIKE '%schedule-youtube-monitor%' THEN 'Schedule YouTube Monitor'
      ELSE 'Other'
    END as job_type,
    CASE 
      WHEN j.last_run IS NULL THEN 'Never Run'
      WHEN j.last_run < NOW() - INTERVAL '1 hour' THEN 'More than 1 hour ago'
      WHEN j.last_run < NOW() - INTERVAL '1 day' THEN 'Today'
      ELSE 'Recently'
    END as status
  FROM cron.job j
  ORDER BY j.jobid;
$$;

-- 5. Grant execute permission
GRANT EXECUTE ON FUNCTION public.get_all_cron_jobs_with_last_run() TO authenticated;

-- 6. Create the missing cron_jobs table (if it doesn't exist)
CREATE TABLE IF NOT EXISTS cron_jobs (
  id bigserial primary key,
  user_id uuid references auth.users(id) on delete cascade,
  job_name text not null,
  schedule text not null,
  command text not null,
  active boolean default true,
  last_run timestamptz,
  next_run timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 7. Add RLS policies for cron_jobs table
ALTER TABLE cron_jobs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own cron jobs" ON cron_jobs
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own cron jobs" ON cron_jobs
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own cron jobs" ON cron_jobs
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own cron jobs" ON cron_jobs
  FOR DELETE USING (auth.uid() = user_id);

-- 8. Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_cron_jobs_user_id ON cron_jobs(user_id);
CREATE INDEX IF NOT EXISTS idx_cron_jobs_active ON cron_jobs(active);
CREATE INDEX IF NOT EXISTS idx_cron_jobs_last_run ON cron_jobs(last_run);

-- 9. Update existing youtube_channels with default values
UPDATE youtube_channels 
SET 
  scan_completed_at = COALESCE(scan_completed_at, created_at),
  last_scanned_at = COALESCE(last_scanned_at, created_at),
  scan_started_at = COALESCE(scan_started_at, created_at)
WHERE scan_completed_at IS NULL 
   OR last_scanned_at IS NULL 
   OR scan_started_at IS NULL;

-- 10. Test the functions
SELECT 
  'FUNCTION TEST' as test_type,
  'get_youtube_monitoring_status' as function_name,
  COUNT(*) as result_count
FROM public.get_youtube_monitoring_status();

SELECT 
  'FUNCTION TEST' as test_type,
  'get_all_cron_jobs_with_last_run' as function_name,
  COUNT(*) as result_count
FROM public.get_all_cron_jobs_with_last_run();

-- 11. Verify table structure
SELECT 
  'SCHEMA VERIFICATION' as check_type,
  'youtube_channels' as table_name,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns 
WHERE table_name = 'youtube_channels' 
  AND column_name IN ('scan_completed_at', 'last_scanned_at', 'scan_started_at')
ORDER BY column_name;
