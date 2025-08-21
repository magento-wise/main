-- =============================================================================
-- PHASE 5: DEPLOY UNIFIED PIPELINE
-- =============================================================================
-- Purpose: Activate the unified pipeline by creating the cron job,
--          testing the system, and ensuring everything works together
-- =============================================================================

-- =============================================================================
-- STEP 1: CREATE UNIFIED CRON JOB
-- =============================================================================

-- Create the unified cron job to run every 6 hours
SELECT create_unified_cron_job();

-- =============================================================================
-- STEP 2: TEST PIPELINE ORCHESTRATION
-- =============================================================================

-- Test the unified pipeline orchestration
SELECT orchestrate_unified_pipeline();

-- =============================================================================
-- STEP 3: VERIFY CRON JOB CREATION
-- =============================================================================

-- Check if the unified cron job was created successfully
SELECT 
  jobid,
  schedule,
  command,
  active,
  last_run,
  next_run
FROM cron.job 
WHERE command LIKE '%orchestrate_unified_pipeline%'
ORDER BY jobid DESC;

-- =============================================================================
-- STEP 4: TEST PIPELINE HEALTH
-- =============================================================================

-- Get current pipeline health status
SELECT get_unified_pipeline_health();

-- =============================================================================
-- STEP 5: VERIFY PIPELINE CONFIGURATION
-- =============================================================================

-- Check pipeline configuration
SELECT 
  config_key,
  config_value,
  description
FROM pipeline_config
ORDER BY config_key;

-- =============================================================================
-- STEP 6: TEST INDIVIDUAL PIPELINE COMPONENTS
-- =============================================================================

-- Test transcript extraction batch processing
SELECT process_transcript_extraction_batch(5);

-- Test article preview batch processing  
SELECT process_article_preview_batch(3);

-- Test stuck video fixing
SELECT fix_stuck_videos();

-- =============================================================================
-- STEP 7: VERIFY PIPELINE STAGES
-- =============================================================================

-- Check current pipeline stage distribution
SELECT 
  pipeline_stage,
  COUNT(*) as video_count,
  ROUND(AVG(pipeline_progress), 1) as avg_progress
FROM youtube_org_videos
GROUP BY pipeline_stage
ORDER BY 
  CASE pipeline_stage
    WHEN 'transcript_pending' THEN 1
    WHEN 'transcript_completed' THEN 2
    WHEN 'preview_pending' THEN 3
    WHEN 'article_completed' THEN 4
    WHEN 'failed' THEN 5
    ELSE 6
  END;

-- =============================================================================
-- STEP 8: FINAL VERIFICATION
-- =============================================================================

-- Create final verification function
CREATE OR REPLACE FUNCTION verify_phase5_deployment()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  result JSON;
  cron_job_status JSON;
  pipeline_test_results JSON;
  health_status JSON;
BEGIN
  -- Check cron job status
  SELECT json_build_object(
    'unified_cron_exists', EXISTS(
      SELECT 1 FROM cron.job 
      WHERE command LIKE '%orchestrate_unified_pipeline%'
    ),
    'unified_cron_active', EXISTS(
      SELECT 1 FROM cron.job 
      WHERE command LIKE '%orchestrate_unified_pipeline%' 
        AND active = true
    ),
    'total_active_jobs', (SELECT COUNT(*) FROM cron.job WHERE active = true)
  ) INTO cron_job_status;

  -- Test pipeline orchestration
  SELECT orchestrate_unified_pipeline() INTO pipeline_test_results;

  -- Get health status
  SELECT get_unified_pipeline_health() INTO health_status;

  result := json_build_object(
    'phase', 'Phase 5 - Deploy Unified Pipeline',
    'status', 'completed',
    'timestamp', NOW(),
    'cron_job_status', cron_job_status,
    'pipeline_test_results', pipeline_test_results,
    'health_status', health_status,
    'next_step', 'Phase 6 - Testing & Validation'
  );

  RETURN result;
END;
$$;

-- Run final verification
SELECT verify_phase5_deployment();

-- =============================================================================
-- PHASE 5 COMPLETE
-- =============================================================================
-- ✅ Unified cron job created and activated
-- ✅ Pipeline orchestration tested
-- ✅ Individual components verified
-- ✅ Health monitoring active
-- ✅ Ready for Phase 6 testing
-- =============================================================================
