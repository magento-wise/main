-- Phase 4: Consolidate and Clean Up Duplicate Processes
-- This script removes conflicting systems and creates unified pipeline

-- =============================================================================
-- STEP 1: ANALYZE CURRENT DUPLICATE PROCESSES
-- =============================================================================

-- Check for duplicate cron jobs
SELECT 
  'DUPLICATE CRON JOBS ANALYSIS' as check_type,
  schedule,
  COUNT(*) as job_count,
  string_agg(jobid::text, ', ') as job_ids,
  string_agg(
    CASE 
      WHEN command LIKE '%youtube-monitor%' THEN 'youtube-monitor'
      WHEN command LIKE '%schedule-youtube-monitor%' THEN 'schedule-youtube-monitor'
      ELSE 'other'
    END, ', '
  ) as job_types
FROM cron.job
WHERE command LIKE '%youtube%'
GROUP BY schedule
HAVING COUNT(*) > 1;

-- Check for conflicting processing states
SELECT 
  'PROCESSING CONFLICTS' as check_type,
  COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_videos,
  COUNT(CASE WHEN status = 'processing' THEN 1 END) as processing_videos,
  COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_videos,
  COUNT(CASE WHEN pipeline_stage LIKE '%_processing' THEN 1 END) as pipeline_processing
FROM youtube_org_videos;

-- =============================================================================
-- STEP 2: BACKUP CURRENT CRON CONFIGURATION
-- =============================================================================

-- Create backup table for cron jobs
CREATE TABLE IF NOT EXISTS cron_jobs_backup AS
SELECT 
  jobid,
  schedule,
  command,
  nodename,
  nodeport,
  database,
  username,
  active,
  jobname,
  NOW() as backup_date
FROM cron.job
WHERE command LIKE '%youtube%';

-- =============================================================================
-- STEP 3: REMOVE DUPLICATE AND CONFLICTING CRON JOBS
-- =============================================================================

-- Disable all YouTube-related cron jobs first
UPDATE cron.job 
SET active = false 
WHERE command LIKE '%youtube%';

-- Remove old/conflicting YouTube cron jobs, keeping only the best one per schedule
DELETE FROM cron.job 
WHERE command LIKE '%youtube%' 
  AND jobid NOT IN (
    -- Keep the most recent job for each unique schedule
    SELECT DISTINCT ON (schedule) jobid
    FROM cron.job 
    WHERE command LIKE '%youtube%'
    ORDER BY schedule, jobid DESC
  );

-- Remove any jobs with old project URLs
DELETE FROM cron.job 
WHERE command LIKE '%vlqrmcmgcspcpwubvhwi%';

-- =============================================================================
-- STEP 4: CREATE UNIFIED CRON JOB SYSTEM
-- =============================================================================

-- Create single, unified YouTube monitoring cron job
SELECT cron.schedule(
  'unified-youtube-pipeline',
  '0 */6 * * *', -- Every 6 hours
  $$
  SELECT net.http_post(
    url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/schedule-youtube-monitor',
    headers := '{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3b3V6dHJ4bHBxeW55enN4dXRxIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0ODkzMzg0OCwiZXhwIjoyMDY0NTA5ODQ4fQ.YjAWntwbSwKy4ooJOUGRiKhiXfAXqLdmCLYHW2Ym4CY"}'::jsonb,
    body := '{"trigger": "cron", "automated": true, "unified_pipeline": true}'::jsonb
  );
  $$
);

-- Create pipeline maintenance cron job (runs more frequently)
SELECT cron.schedule(
  'pipeline-maintenance',
  '*/30 * * * *', -- Every 30 minutes
  $$
  SELECT public.fix_stuck_videos();
  SELECT public.process_pending_transcripts();
  $$
);

-- =============================================================================
-- STEP 5: REMOVE MANUAL PROCESSING DEPENDENCIES
-- =============================================================================

-- List manual processing functions that should be removed
SELECT 
  'MANUAL FUNCTIONS TO REMOVE' as check_type,
  routine_name,
  routine_type
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name LIKE '%manual%'
  OR routine_name LIKE '%emergency%'
  OR routine_name LIKE '%stuck%'
  AND routine_name NOT IN ('fix_stuck_videos'); -- Keep the automated one

-- Remove manual processing functions (keeping the ones we need)
DROP FUNCTION IF EXISTS process_stuck_videos_emergency(INTEGER);
DROP FUNCTION IF EXISTS extract_missing_transcripts();
DROP FUNCTION IF EXISTS manual_fix_stuck_videos();
DROP FUNCTION IF EXISTS emergency_video_processor();

-- =============================================================================
-- STEP 6: CREATE UNIFIED PROCESSING FUNCTIONS
-- =============================================================================

CREATE OR REPLACE FUNCTION process_pending_transcripts()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  processed_count INTEGER := 0;
  result JSON;
  video_record RECORD;
BEGIN
  -- Process videos in transcript_pending stage
  FOR video_record IN 
    SELECT video_id, user_id 
    FROM youtube_org_videos 
    WHERE pipeline_stage = 'transcript_pending'
    ORDER BY created_at ASC
    LIMIT 20
  LOOP
    -- Mark as processing
    PERFORM advance_pipeline_stage(
      video_record.video_id, 
      'transcript_processing',
      '{"started_at": "' || NOW() || '"}'::jsonb
    );
    
    -- Queue for real transcript extraction
    PERFORM extract_real_transcript(video_record.video_id, video_record.user_id);
    
    processed_count := processed_count + 1;
  END LOOP;
  
  result := json_build_object(
    'success', true,
    'function', 'process_pending_transcripts',
    'videos_queued', processed_count,
    'timestamp', NOW()
  );
  
  RETURN result;
END;
$$;

CREATE OR REPLACE FUNCTION run_unified_pipeline(p_user_id UUID DEFAULT NULL)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  result JSON;
  stage_results JSON[];
  temp_result JSON;
BEGIN
  -- Step 1: Fix any stuck videos
  SELECT fix_stuck_videos() INTO temp_result;
  stage_results := array_append(stage_results, temp_result);
  
  -- Step 2: Process pending transcripts
  SELECT process_pending_transcripts() INTO temp_result;
  stage_results := array_append(stage_results, temp_result);
  
  -- Step 3: Advance videos to next stages
  UPDATE youtube_org_videos 
  SET 
    pipeline_stage = 'preview_completed',
    last_pipeline_update = NOW()
  WHERE pipeline_stage = 'transcript_completed'
    AND video_id IN (SELECT video_id FROM article_previews)
    AND (p_user_id IS NULL OR user_id = p_user_id);
  
  result := json_build_object(
    'success', true,
    'function', 'run_unified_pipeline',
    'user_id', p_user_id,
    'stage_results', stage_results,
    'timestamp', NOW()
  );
  
  RETURN result;
END;
$$;

-- =============================================================================
-- STEP 7: CREATE PROCESS DEDUPLICATION SYSTEM
-- =============================================================================

CREATE TABLE IF NOT EXISTS pipeline_locks (
  lock_name TEXT PRIMARY KEY,
  locked_by TEXT NOT NULL,
  locked_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  metadata JSONB DEFAULT '{}'
);

CREATE OR REPLACE FUNCTION acquire_pipeline_lock(
  p_lock_name TEXT,
  p_locked_by TEXT,
  p_duration_minutes INTEGER DEFAULT 30
)
RETURNS BOOLEAN
LANGUAGE plpgsql
AS $$
DECLARE
  lock_acquired BOOLEAN := FALSE;
BEGIN
  -- Clean up expired locks first
  DELETE FROM pipeline_locks 
  WHERE expires_at < NOW();
  
  -- Try to acquire lock
  INSERT INTO pipeline_locks (lock_name, locked_by, expires_at)
  VALUES (
    p_lock_name, 
    p_locked_by, 
    NOW() + INTERVAL '1 minute' * p_duration_minutes
  )
  ON CONFLICT (lock_name) DO NOTHING;
  
  -- Check if we got the lock
  SELECT EXISTS (
    SELECT 1 FROM pipeline_locks 
    WHERE lock_name = p_lock_name 
      AND locked_by = p_locked_by
  ) INTO lock_acquired;
  
  RETURN lock_acquired;
END;
$$;

CREATE OR REPLACE FUNCTION release_pipeline_lock(
  p_lock_name TEXT,
  p_locked_by TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
AS $$
BEGIN
  DELETE FROM pipeline_locks 
  WHERE lock_name = p_lock_name 
    AND locked_by = p_locked_by;
  
  RETURN FOUND;
END;
$$;

-- =============================================================================
-- STEP 8: CREATE COORDINATED PROCESSING WRAPPER
-- =============================================================================

CREATE OR REPLACE FUNCTION coordinated_youtube_processing()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  lock_acquired BOOLEAN;
  process_id TEXT;
  result JSON;
BEGIN
  -- Generate unique process ID
  process_id := 'youtube_process_' || extract(epoch from now()) || '_' || random();
  
  -- Try to acquire global processing lock
  lock_acquired := acquire_pipeline_lock('youtube_global_processing', process_id, 60);
  
  IF NOT lock_acquired THEN
    RETURN json_build_object(
      'success', false,
      'reason', 'Another process is already running',
      'timestamp', NOW()
    );
  END IF;
  
  BEGIN
    -- Run the unified pipeline
    SELECT run_unified_pipeline() INTO result;
    
    -- Add success metadata
    result := result || json_build_object(
      'process_id', process_id,
      'lock_acquired', true
    );
    
  EXCEPTION WHEN OTHERS THEN
    result := json_build_object(
      'success', false,
      'error', SQLERRM,
      'process_id', process_id,
      'timestamp', NOW()
    );
  END;
  
  -- Always release the lock
  PERFORM release_pipeline_lock('youtube_global_processing', process_id);
  
  RETURN result;
END;
$$;

-- =============================================================================
-- STEP 9: UPDATE EDGE FUNCTION INTEGRATION
-- =============================================================================

-- Create function for edge functions to call
CREATE OR REPLACE FUNCTION invoke_coordinated_processing(
  p_trigger_source TEXT DEFAULT 'unknown'
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  result JSON;
BEGIN
  -- Log the invocation
  INSERT INTO processing_errors (
    error_type, 
    error_message, 
    created_at
  ) VALUES (
    'pipeline_invocation',
    'Coordinated processing started from: ' || p_trigger_source,
    NOW()
  );
  
  -- Run coordinated processing
  SELECT coordinated_youtube_processing() INTO result;
  
  -- Add trigger source to result
  result := result || json_build_object('trigger_source', p_trigger_source);
  
  RETURN result;
END;
$$;

-- =============================================================================
-- STEP 10: CLEANUP TEMPORARY TABLES AND FUNCTIONS
-- =============================================================================

-- Remove temporary manual fix tables
DROP TABLE IF EXISTS temp_stuck_videos;
DROP TABLE IF EXISTS manual_processing_log;

-- Remove old manual triggers
DROP TRIGGER IF EXISTS manual_video_processor ON youtube_org_videos;
DROP TRIGGER IF EXISTS emergency_article_creator ON article_previews;

-- =============================================================================
-- STEP 11: CREATE MONITORING FOR UNIFIED SYSTEM
-- =============================================================================

CREATE OR REPLACE FUNCTION get_processing_health()
RETURNS JSON
LANGUAGE sql
STABLE
AS $$
  SELECT json_build_object(
    'active_locks', (SELECT COUNT(*) FROM pipeline_locks WHERE expires_at > NOW()),
    'pending_videos', (SELECT COUNT(*) FROM youtube_org_videos WHERE pipeline_stage = 'transcript_pending'),
    'processing_videos', (SELECT COUNT(*) FROM youtube_org_videos WHERE pipeline_stage LIKE '%_processing'),
    'stuck_videos', (SELECT COUNT(*) FROM get_stuck_videos(2)),
    'recent_errors', (
      SELECT COUNT(*) FROM processing_errors 
      WHERE created_at > NOW() - INTERVAL '1 hour'
        AND error_type != 'pipeline_invocation'
    ),
    'last_successful_run', (
      SELECT MAX(created_at) FROM processing_errors 
      WHERE error_message LIKE '%success%'
    ),
    'cron_jobs_active', (
      SELECT COUNT(*) FROM cron.job 
      WHERE active = true AND command LIKE '%youtube%'
    )
  );
$$;

-- =============================================================================
-- STEP 12: GRANT PERMISSIONS
-- =============================================================================

GRANT EXECUTE ON FUNCTION process_pending_transcripts() TO authenticated;
GRANT EXECUTE ON FUNCTION run_unified_pipeline(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION coordinated_youtube_processing() TO authenticated;
GRANT EXECUTE ON FUNCTION invoke_coordinated_processing(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION get_processing_health() TO authenticated;
GRANT EXECUTE ON FUNCTION acquire_pipeline_lock(TEXT, TEXT, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION release_pipeline_lock(TEXT, TEXT) TO authenticated;

-- =============================================================================
-- VERIFICATION QUERIES
-- =============================================================================

-- Check cleanup results
SELECT 
  'CLEANUP VERIFICATION' as check_type,
  (SELECT COUNT(*) FROM cron.job WHERE command LIKE '%youtube%' AND active = true) as active_cron_jobs,
  (SELECT COUNT(*) FROM cron_jobs_backup) as backup_jobs_saved,
  (SELECT COUNT(*) FROM pipeline_locks) as active_locks,
  (SELECT COUNT(*) FROM youtube_org_videos WHERE pipeline_stage IS NOT NULL) as videos_in_pipeline;

-- Show current processing health
SELECT 'PROCESSING HEALTH' as report_type, get_processing_health() as health_status;

-- Show active cron jobs (should be minimal and clean)
SELECT 
  'ACTIVE CRON JOBS' as check_type,
  jobid,
  schedule,
  active,
  CASE 
    WHEN command LIKE '%unified-youtube-pipeline%' THEN 'Main Pipeline'
    WHEN command LIKE '%pipeline-maintenance%' THEN 'Maintenance'
    ELSE 'Other'
  END as job_purpose
FROM cron.job 
WHERE command LIKE '%youtube%' OR command LIKE '%pipeline%'
ORDER BY jobid;