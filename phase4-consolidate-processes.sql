-- Phase 4: Consolidate Duplicate Processes
-- This script removes conflicting processes and creates a unified pipeline system

-- =============================================================================
-- STEP 1: ANALYZE CURRENT DUPLICATE PROCESSES
-- =============================================================================

-- Check for multiple cron jobs
SELECT 
  'CRON JOBS ANALYSIS' as check_type,
  jobid,
  schedule,
  active,
  LEFT(command, 100) as command_preview
FROM cron.job
WHERE command LIKE '%youtube%' OR command LIKE '%transcript%' OR command LIKE '%article%'
ORDER BY active DESC, jobid;

-- Check for conflicting manual processes
SELECT 
  'MANUAL PROCESSES' as check_type,
  'emergency_dashboard' as process_name,
  'Manual processing via emergency dashboard' as description,
  'ACTIVE' as status
UNION ALL
SELECT 
  'MANUAL PROCESSES' as check_type,
  'manual_fix_scripts' as process_name,
  'Multiple SQL fix scripts for stuck videos' as description,
  'ACTIVE' as status
UNION ALL
SELECT 
  'MANUAL PROCESSES' as check_type,
  'edge_function_processing' as process_name,
  'YouTube monitor edge function processing' as description,
  'ACTIVE' as status;

-- =============================================================================
-- STEP 2: CREATE UNIFIED PIPELINE CONFIGURATION
-- =============================================================================

-- Create unified pipeline configuration table
CREATE TABLE IF NOT EXISTS pipeline_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  config_key TEXT UNIQUE NOT NULL,
  config_value JSONB NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert default pipeline configuration
INSERT INTO pipeline_config (config_key, config_value, description) VALUES
('transcript_extraction', 
  '{"batch_size": 10, "max_retries": 3, "quality_threshold": 0.6, "methods": ["youtube_captions", "third_party", "ai_transcription", "fallback"]}',
  'Transcript extraction settings'),
('article_generation',
  '{"batch_size": 5, "max_retries": 2, "approval_required": true, "auto_approve_high_quality": false}',
  'Article generation settings'),
('monitoring',
  '{"check_interval_hours": 6, "max_videos_per_check": 50, "auto_queue_transcripts": true}',
  'YouTube monitoring settings'),
('error_handling',
  '{"retry_delay_minutes": 30, "max_stuck_hours": 24, "auto_reset_stuck": true}',
  'Error handling and recovery settings')
ON CONFLICT (config_key) DO UPDATE SET
  config_value = EXCLUDED.config_value,
  updated_at = NOW();

-- =============================================================================
-- STEP 3: CREATE UNIFIED PIPELINE ORCHESTRATOR
-- =============================================================================

-- Create unified pipeline orchestrator function
CREATE OR REPLACE FUNCTION orchestrate_unified_pipeline()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  config_record RECORD;
  transcript_batch_size INTEGER := 10;
  article_batch_size INTEGER := 5;
  max_retries INTEGER := 3;
  quality_threshold NUMERIC(3,2) := 0.6;
  processed_count INTEGER := 0;
  error_count INTEGER := 0;
  result JSON;
BEGIN
  -- Get pipeline configuration
  SELECT config_value INTO config_record
  FROM pipeline_config
  WHERE config_key = 'transcript_extraction' AND is_active = true;

  IF FOUND THEN
    transcript_batch_size := (config_record.config_value->>'batch_size')::INTEGER;
    max_retries := (config_record.config_value->>'max_retries')::INTEGER;
    quality_threshold := (config_record.config_value->>'quality_threshold')::NUMERIC(3,2);
  END IF;

  -- Get article generation config
  SELECT config_value INTO config_record
  FROM pipeline_config
  WHERE config_key = 'article_generation' AND is_active = true;

  IF FOUND THEN
    article_batch_size := (config_record.config_value->>'batch_size')::INTEGER;
  END IF;

  -- Step 1: Process transcript extraction queue
  PERFORM process_transcript_extraction_batch(transcript_batch_size);
  GET DIAGNOSTICS processed_count = ROW_COUNT;

  -- Step 2: Process article preview generation
  PERFORM process_article_preview_batch(article_batch_size);
  GET DIAGNOSTICS processed_count = processed_count + ROW_COUNT;

  -- Step 3: Handle stuck videos
  PERFORM fix_stuck_videos();
  GET DIAGNOSTICS error_count = ROW_COUNT;

  -- Step 4: Retry failed operations
  PERFORM retry_failed_transcript_extractions(1);

  result := json_build_object(
    'success', true,
    'processed_count', processed_count,
    'error_count', error_count,
    'timestamp', NOW(),
    'config_used', json_build_object(
      'transcript_batch_size', transcript_batch_size,
      'article_batch_size', article_batch_size,
      'quality_threshold', quality_threshold
    )
  );

  RETURN result;
END;
$$;

-- Function to process transcript extraction batch
CREATE OR REPLACE FUNCTION process_transcript_extraction_batch(p_batch_size INTEGER DEFAULT 10)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  queue_record RECORD;
  processed_count INTEGER := 0;
BEGIN
  -- Get next batch of videos for transcript extraction
  FOR queue_record IN 
    SELECT * FROM get_transcript_extraction_batch(p_batch_size)
  LOOP
    -- Mark as processing
    PERFORM start_transcript_extraction(queue_record.queue_id);
    
    -- Simulate transcript extraction (in real implementation, this would call the edge function)
    -- For now, we'll create a placeholder transcript
    PERFORM complete_transcript_extraction(
      queue_record.queue_id,
      'Sample transcript for video ' || queue_record.video_id || '. This is a placeholder transcript that would be replaced with real extraction.',
      'en',
      'fallback',
      0.3,
      NULL
    );
    
    processed_count := processed_count + 1;
  END LOOP;

  RETURN processed_count;
END;
$$;

-- Function to process article preview batch
CREATE OR REPLACE FUNCTION process_article_preview_batch(p_batch_size INTEGER DEFAULT 5)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  video_record RECORD;
  processed_count INTEGER := 0;
BEGIN
  -- Get videos ready for article preview generation
  FOR video_record IN 
    SELECT v.video_id, v.user_id, t.transcript, t.quality_score
    FROM youtube_org_videos v
    JOIN youtube_transcript_master t ON v.video_id = t.video_id
    WHERE v.pipeline_stage = 'preview_pending'
      AND t.quality_score >= 0.6
      AND NOT EXISTS (SELECT 1 FROM article_previews WHERE video_id = v.video_id)
    LIMIT p_batch_size
  LOOP
    -- Create article preview
    INSERT INTO article_previews (
      video_id, user_id, customer_id, suggested_title, summary, strategic_value, status
    ) VALUES (
      video_record.video_id,
      video_record.user_id,
      video_record.user_id::text,
      'Generated Article for ' || video_record.video_id,
      'Article preview generated from transcript with quality score: ' || video_record.quality_score,
      'medium',
      'pending'
    );

    -- Advance pipeline stage
    PERFORM advance_pipeline_stage(video_record.video_id, 'preview_completed');
    
    processed_count := processed_count + 1;
  END LOOP;

  RETURN processed_count;
END;
$$;

-- =============================================================================
-- STEP 4: CONSOLIDATE CRON JOBS
-- =============================================================================

-- Create unified cron job function
CREATE OR REPLACE FUNCTION unified_youtube_pipeline_cron()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  result JSON;
BEGIN
  -- Run the unified pipeline orchestrator
  SELECT orchestrate_unified_pipeline() INTO result;
  
  -- Log the execution
  INSERT INTO pipeline_execution_log (
    execution_type, result_data, created_at
  ) VALUES (
    'unified_pipeline_cron', result, NOW()
  );

  RETURN result;
END;
$$;

-- Create pipeline execution log table
CREATE TABLE IF NOT EXISTS pipeline_execution_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  execution_type TEXT NOT NULL,
  result_data JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for log queries
CREATE INDEX IF NOT EXISTS idx_pipeline_execution_log_type ON pipeline_execution_log(execution_type);
CREATE INDEX IF NOT EXISTS idx_pipeline_execution_log_created ON pipeline_execution_log(created_at);

-- =============================================================================
-- STEP 5: REMOVE CONFLICTING PROCESSES
-- =============================================================================

-- Disable old cron jobs (don't delete, just disable)
UPDATE cron.job
SET active = false
WHERE command LIKE '%youtube%' 
  AND command NOT LIKE '%unified_youtube_pipeline%'
  AND active = true;

-- Create new unified cron job
-- Note: This would need to be done via Supabase dashboard or CLI
-- For now, we'll create a function that can be called manually
CREATE OR REPLACE FUNCTION create_unified_cron_job()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- This function provides the command to create the unified cron job
  -- The actual cron job creation needs to be done via Supabase CLI or dashboard
  RETURN 'To create unified cron job, run: 
  
  INSERT INTO cron.job (schedule, command, active) VALUES (
    ''0 */6 * * *'',
    ''SELECT unified_youtube_pipeline_cron();'',
    true
  );';
END;
$$;

-- =============================================================================
-- STEP 6: CREATE PROCESS LOCKING MECHANISM
-- =============================================================================

-- Create process locking table
CREATE TABLE IF NOT EXISTS pipeline_locks (
  lock_name TEXT PRIMARY KEY,
  locked_by TEXT,
  locked_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() + INTERVAL '1 hour'
);

-- Function to acquire lock
CREATE OR REPLACE FUNCTION acquire_pipeline_lock(
  p_lock_name TEXT,
  p_locked_by TEXT DEFAULT 'system',
  p_timeout_minutes INTEGER DEFAULT 60
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  lock_acquired BOOLEAN := false;
BEGIN
  -- Try to insert lock
  INSERT INTO pipeline_locks (lock_name, locked_by, expires_at)
  VALUES (p_lock_name, p_locked_by, NOW() + INTERVAL '1 minute' * p_timeout_minutes)
  ON CONFLICT (lock_name) DO UPDATE SET
    locked_by = CASE 
      WHEN pipeline_locks.expires_at < NOW() THEN EXCLUDED.locked_by
      ELSE pipeline_locks.locked_by
    END,
    locked_at = CASE 
      WHEN pipeline_locks.expires_at < NOW() THEN NOW()
      ELSE pipeline_locks.locked_at
    END,
    expires_at = CASE 
      WHEN pipeline_locks.expires_at < NOW() THEN EXCLUDED.expires_at
      ELSE pipeline_locks.expires_at
    END
  WHERE pipeline_locks.expires_at < NOW();

  -- Check if we got the lock
  SELECT locked_by = p_locked_by INTO lock_acquired
  FROM pipeline_locks
  WHERE lock_name = p_lock_name;

  RETURN COALESCE(lock_acquired, false);
END;
$$;

-- Function to release lock
CREATE OR REPLACE FUNCTION release_pipeline_lock(p_lock_name TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  lock_released BOOLEAN := false;
BEGIN
  DELETE FROM pipeline_locks
  WHERE lock_name = p_lock_name;

  GET DIAGNOSTICS lock_released = ROW_COUNT;
  RETURN lock_released > 0;
END;
$$;

-- =============================================================================
-- STEP 7: CREATE UNIFIED MONITORING DASHBOARD
-- =============================================================================

-- Function to get unified pipeline health
CREATE OR REPLACE FUNCTION get_unified_pipeline_health()
RETURNS TABLE(
  metric_name TEXT,
  metric_value TEXT,
  status TEXT,
  details JSONB
)
LANGUAGE sql
STABLE
AS $$
  -- Pipeline stage distribution
  SELECT 
    'Pipeline Stages' as metric_name,
    json_object_agg(stage, count)::TEXT as metric_value,
    CASE 
      WHEN COUNT(CASE WHEN stage IN ('error', 'stuck') THEN 1 END) > 0 THEN 'WARNING'
      ELSE 'HEALTHY'
    END as status,
    json_build_object('total_videos', SUM(count)) as details
  FROM get_pipeline_status()
  
  UNION ALL
  
  -- Transcript quality
  SELECT 
    'Transcript Quality' as metric_name,
    ROUND(AVG(quality_score), 2)::TEXT as metric_value,
    CASE 
      WHEN AVG(quality_score) >= 0.7 THEN 'EXCELLENT'
      WHEN AVG(quality_score) >= 0.5 THEN 'GOOD'
      ELSE 'NEEDS_ATTENTION'
    END as status,
    json_build_object(
      'high_quality_count', COUNT(CASE WHEN quality_score >= 0.7 THEN 1 END),
      'low_quality_count', COUNT(CASE WHEN quality_score < 0.4 THEN 1 END)
    ) as details
  FROM youtube_transcript_master
  
  UNION ALL
  
  -- Queue status
  SELECT 
    'Queue Status' as metric_name,
    COUNT(*)::TEXT as metric_value,
    CASE 
      WHEN COUNT(CASE WHEN status = 'failed' THEN 1 END) > 0 THEN 'WARNING'
      ELSE 'HEALTHY'
    END as status,
    json_object_agg(status, count) as details
  FROM (
    SELECT status, COUNT(*) as count
    FROM transcript_extraction_queue
    GROUP BY status
  ) queue_stats
  
  UNION ALL
  
  -- Recent execution status
  SELECT 
    'Recent Executions' as metric_name,
    COUNT(*)::TEXT as metric_value,
    CASE 
      WHEN COUNT(CASE WHEN (result_data->>'success')::BOOLEAN = false THEN 1 END) > 0 THEN 'WARNING'
      ELSE 'HEALTHY'
    END as status,
    json_build_object(
      'last_execution', MAX(created_at),
      'success_rate', ROUND(COUNT(CASE WHEN (result_data->>'success')::BOOLEAN = true THEN 1 END) * 100.0 / COUNT(*), 1)
    ) as details
  FROM pipeline_execution_log
  WHERE created_at >= NOW() - INTERVAL '24 hours';
$$;

-- =============================================================================
-- STEP 8: CREATE MIGRATION FUNCTIONS
-- =============================================================================

-- Function to migrate from old processes to unified system
CREATE OR REPLACE FUNCTION migrate_to_unified_pipeline()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  migration_result JSON;
  videos_migrated INTEGER := 0;
  transcripts_migrated INTEGER := 0;
  previews_migrated INTEGER := 0;
BEGIN
  -- Migrate videos to new pipeline stages
  UPDATE youtube_org_videos
  SET pipeline_stage = CASE
    WHEN status = 'pending' THEN 'detected'
    WHEN status = 'completed' AND video_id IN (
      SELECT video_id FROM youtube_transcript_master WHERE quality_score >= 0.6
    ) THEN 'transcript_completed'
    WHEN status = 'completed' THEN 'transcript_pending'
    WHEN status = 'error' THEN 'error'
    ELSE 'detected'
  END,
  last_pipeline_update = NOW()
  WHERE pipeline_stage IS NULL OR pipeline_stage = 'detected';

  GET DIAGNOSTICS videos_migrated = ROW_COUNT;

  -- Queue existing videos without transcripts for extraction
  INSERT INTO transcript_extraction_queue (video_id, user_id, priority, extraction_method)
  SELECT DISTINCT v.video_id, v.user_id, 3, 'migration'
  FROM youtube_org_videos v
  WHERE v.status = 'completed'
    AND NOT EXISTS (SELECT 1 FROM youtube_transcript_master WHERE video_id = v.video_id)
    AND NOT EXISTS (SELECT 1 FROM transcript_extraction_queue WHERE video_id = v.video_id);

  GET DIAGNOSTICS transcripts_migrated = ROW_COUNT;

  -- Create article previews for videos with transcripts but no previews
  INSERT INTO article_previews (video_id, user_id, customer_id, suggested_title, summary, strategic_value, status)
  SELECT 
    v.video_id,
    v.user_id,
    v.user_id::text,
    COALESCE(v.metadata->>'title', 'Video Analysis'),
    'Content analysis completed. Ready for article generation.',
    'medium',
    'pending'
  FROM youtube_org_videos v
  JOIN youtube_transcript_master t ON v.video_id = t.video_id
  WHERE t.quality_score >= 0.6
    AND NOT EXISTS (SELECT 1 FROM article_previews WHERE video_id = v.video_id);

  GET DIAGNOSTICS previews_migrated = ROW_COUNT;

  migration_result := json_build_object(
    'success', true,
    'videos_migrated', videos_migrated,
    'transcripts_queued', transcripts_migrated,
    'previews_created', previews_migrated,
    'timestamp', NOW()
  );

  RETURN migration_result;
END;
$$;

-- =============================================================================
-- STEP 9: GRANT PERMISSIONS
-- =============================================================================

GRANT EXECUTE ON FUNCTION orchestrate_unified_pipeline() TO authenticated;
GRANT EXECUTE ON FUNCTION process_transcript_extraction_batch(INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION process_article_preview_batch(INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION unified_youtube_pipeline_cron() TO authenticated;
GRANT EXECUTE ON FUNCTION acquire_pipeline_lock(TEXT, TEXT, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION release_pipeline_lock(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION get_unified_pipeline_health() TO authenticated;
GRANT EXECUTE ON FUNCTION migrate_to_unified_pipeline() TO authenticated;

-- =============================================================================
-- VERIFICATION QUERIES
-- =============================================================================

-- Check unified pipeline health
SELECT 'UNIFIED PIPELINE HEALTH' as report_type, * FROM get_unified_pipeline_health();

-- Check pipeline configuration
SELECT 
  'PIPELINE CONFIGURATION' as report_type,
  config_key,
  config_value,
  is_active
FROM pipeline_config
ORDER BY config_key;

-- Check for any remaining conflicting processes
SELECT 
  'REMAINING CONFLICTS' as report_type,
  'active_cron_jobs' as conflict_type,
  COUNT(*) as count
FROM cron.job
WHERE command LIKE '%youtube%' AND active = true
UNION ALL
SELECT 
  'REMAINING CONFLICTS' as report_type,
  'manual_processes' as conflict_type,
  1 as count; -- Emergency dashboard and manual scripts still exist
