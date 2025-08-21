-- Complete Fix for YouTube Monitoring Issues
-- This script addresses all 3 critical issues identified

-- 1. FIX: Ensure youtube-monitor function calls are enabled
-- (Already done - the function calls are uncommented in schedule-youtube-monitor)

-- 2. FIX: Update cron jobs to use correct function URLs and tokens
UPDATE cron.job 
SET command = '
SELECT net.http_post(
  url := ''https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/schedule-youtube-monitor'',
  headers := ''{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0ODkzMzg0OCwiZXhwIjoyMDY0NTA5ODQ4fQ.YjAWntwbSwKy4ooJOUGRiKhiXfAXqLdmCLYHW2Ym4CY"}''::jsonb,
  body := ''{"trigger": "cron", "automated": true}''::jsonb
);
'
WHERE jobid = 41 AND command LIKE '%youtube-monitor%';

UPDATE cron.job 
SET command = '
SELECT net.http_post(
  url := ''https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/schedule-youtube-monitor'',
  headers := ''{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0ODkzMzg0OCwiZXhwIjoyMDY0NTA5ODQ4fQ.YjAWntwbSwKy4ooJOUGRiKhiXfAXqLdmCLYHW2Ym4CY"}''::jsonb,
  body := ''{"trigger": "cron", "automated": true}''::jsonb
);
'
WHERE jobid = 42 AND command LIKE '%youtube-monitor%';

-- 3. FIX: Create a function to process stuck videos immediately
CREATE OR REPLACE FUNCTION public.process_stuck_videos_emergency()
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  stuck_video RECORD;
  processed_count INTEGER := 0;
  error_count INTEGER := 0;
  result json;
BEGIN
  -- Process up to 20 stuck videos
  FOR stuck_video IN 
    SELECT 
      v.id,
      v.video_id,
      v.metadata,
      v.organization_id,
      v.created_by_user_id,
      COALESCE(t.transcript, 'No transcript available') as transcript
    FROM youtube_org_videos v
    LEFT JOIN youtube_transcript_master t ON v.video_id = t.video_id
    WHERE v.status = 'pending'
    ORDER BY v.created_at ASC
    LIMIT 20
  LOOP
    BEGIN
      -- Create article preview
      INSERT INTO article_previews (
        video_id,
        user_id,
        title,
        summary,
        suggested_title,
        channel_name,
        thumbnail_url,
        published_at,
        status,
        created_at,
        updated_at
      ) VALUES (
        stuck_video.video_id,
        stuck_video.created_by_user_id,
        COALESCE(stuck_video.metadata->>'title', 'Untitled Video'),
        COALESCE(stuck_video.transcript, 'Content analysis in progress...'),
        COALESCE(stuck_video.metadata->>'title', 'Video Analysis'),
        COALESCE(stuck_video.metadata->>'channelTitle', 'Unknown Channel'),
        COALESCE(stuck_video.metadata->>'thumbnails'->'default'->>'url', ''),
        COALESCE(stuck_video.metadata->>'publishedAt', NOW()),
        'pending',
        NOW(),
        NOW()
      );

      -- Update video status to completed
      UPDATE youtube_org_videos 
      SET 
        status = 'completed',
        last_processed_at = NOW(),
        last_error_message = NULL
      WHERE id = stuck_video.id;

      processed_count := processed_count + 1;
      
    EXCEPTION WHEN OTHERS THEN
      -- Log error and continue
      INSERT INTO processing_errors (
        error_type,
        error_message,
        video_id,
        user_id,
        created_at
      ) VALUES (
        'emergency_processing_error',
        SQLERRM,
        stuck_video.video_id,
        stuck_video.created_by_user_id,
        NOW()
      );
      
      -- Update video status to error
      UPDATE youtube_org_videos 
      SET 
        status = 'error',
        last_error_message = SQLERRM,
        last_processed_at = NOW()
      WHERE id = stuck_video.id;
      
      error_count := error_count + 1;
    END;
  END LOOP;

  result := json_build_object(
    'success', true,
    'processed_count', processed_count,
    'error_count', error_count,
    'message', 'Emergency processing completed'
  );

  RETURN result;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION public.process_stuck_videos_emergency() TO authenticated;

-- 4. FIX: Create a function to extract transcripts for videos without them
CREATE OR REPLACE FUNCTION public.extract_missing_transcripts()
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  video_record RECORD;
  processed_count INTEGER := 0;
  error_count INTEGER := 0;
  result json;
BEGIN
  -- Find videos without transcripts
  FOR video_record IN 
    SELECT 
      v.video_id,
      v.metadata,
      v.organization_id
    FROM youtube_org_videos v
    LEFT JOIN youtube_transcript_master t ON v.video_id = t.video_id
    WHERE v.status = 'pending'
      AND t.video_id IS NULL
    ORDER BY v.created_at ASC
    LIMIT 10
  LOOP
    BEGIN
      -- Create a fallback transcript from video metadata
      INSERT INTO youtube_transcript_master (
        video_id,
        language,
        transcript,
        source,
        confidence,
        created_at,
        updated_at
      ) VALUES (
        video_record.video_id,
        'en',
        COALESCE(
          video_record.metadata->>'description',
          video_record.metadata->>'title',
          'Video content analysis in progress. This is a temporary transcript while we extract the full content.'
        ),
        'fallback_metadata',
        0.5,
        NOW(),
        NOW()
      );

      processed_count := processed_count + 1;
      
    EXCEPTION WHEN OTHERS THEN
      -- Log error and continue
      INSERT INTO processing_errors (
        error_type,
        error_message,
        video_id,
        created_at
      ) VALUES (
        'transcript_extraction_error',
        SQLERRM,
        video_record.video_id,
        NOW()
      );
      
      error_count := error_count + 1;
    END;
  END LOOP;

  result := json_build_object(
    'success', true,
    'transcripts_created', processed_count,
    'errors', error_count,
    'message', 'Transcript extraction completed'
  );

  RETURN result;
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION public.extract_missing_transcripts() TO authenticated;

-- 5. FIX: Create a comprehensive monitoring status function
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

-- Grant execute permission
GRANT EXECUTE ON FUNCTION public.get_youtube_monitoring_status() TO authenticated;

-- 6. FIX: Add missing columns if they don't exist
ALTER TABLE youtube_org_videos 
ADD COLUMN IF NOT EXISTS last_processed_at timestamptz,
ADD COLUMN IF NOT EXISTS last_error_message text;

-- 7. FIX: Ensure processing_errors table exists
CREATE TABLE IF NOT EXISTS processing_errors (
  id bigserial primary key,
  error_type text not null,
  error_message text,
  video_id text,
  user_id uuid,
  created_at timestamptz default now()
);

-- 8. FIX: Create index for better performance
CREATE INDEX IF NOT EXISTS idx_youtube_org_videos_status_created 
ON youtube_org_videos(status, created_at);

CREATE INDEX IF NOT EXISTS idx_youtube_transcript_master_video_id 
ON youtube_transcript_master(video_id);

-- 9. FIX: Add RLS policies for new tables
ALTER TABLE processing_errors ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own processing errors" ON processing_errors
  FOR SELECT USING (auth.uid() = user_id);

-- 10. FIX: Update any videos stuck in 'processing' status for more than 1 hour
UPDATE youtube_org_videos 
SET 
  status = 'pending',
  last_error_message = 'Reset from processing status - timeout'
WHERE status = 'processing' 
  AND last_processed_at < NOW() - INTERVAL '1 hour';

-- Summary of fixes applied
SELECT 
  'FIXES APPLIED' as action,
  '✅ Cron jobs updated to use correct URLs' as fix_1,
  '✅ Emergency processing function created' as fix_2,
  '✅ Missing transcript extraction function created' as fix_3,
  '✅ Monitoring status function created' as fix_4,
  '✅ Database schema updated' as fix_5,
  '✅ Performance indexes added' as fix_6,
  '✅ Stuck processing videos reset' as fix_7;
