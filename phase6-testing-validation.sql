-- Phase 6: Testing & Validation Procedures
-- Comprehensive test suite for the pipeline system

-- =============================================================================
-- STEP 1: CREATE TEST DATA MANAGEMENT SYSTEM
-- =============================================================================

-- Create test data tracking table
CREATE TABLE IF NOT EXISTS pipeline_test_data (
  test_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_name TEXT NOT NULL,
  test_type TEXT NOT NULL, -- 'unit', 'integration', 'end_to_end'
  test_video_ids TEXT[],
  test_user_id UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  cleaned_up_at TIMESTAMP WITH TIME ZONE,
  
  CONSTRAINT valid_test_types CHECK (test_type IN ('unit', 'integration', 'end_to_end'))
);

-- Function to create test video data
CREATE OR REPLACE FUNCTION create_test_video_data(
  p_test_name TEXT,
  p_user_id UUID DEFAULT NULL,
  p_video_count INTEGER DEFAULT 3
)
RETURNS UUID
LANGUAGE plpgsql
AS $$
DECLARE
  test_id UUID;
  test_video_ids TEXT[] := '{}';
  i INTEGER;
  video_id TEXT;
BEGIN
  test_id := gen_random_uuid();
  
  -- Create test user if not provided
  IF p_user_id IS NULL THEN
    -- Use a test user UUID (replace with actual test user)
    p_user_id := '00000000-0000-0000-0000-000000000001'::UUID;
  END IF;
  
  -- Create test videos
  FOR i IN 1..p_video_count LOOP
    video_id := 'TEST_' || test_id || '_' || i;
    test_video_ids := array_append(test_video_ids, video_id);
    
    INSERT INTO youtube_org_videos (
      video_id, user_id, organization_id, status, pipeline_stage,
      metadata, created_at
    ) VALUES (
      video_id,
      p_user_id,
      p_user_id::text,
      'pending',
      'detected',
      json_build_object(
        'title', 'Test Video ' || i || ' for ' || p_test_name,
        'description', 'This is a test video created for pipeline testing',
        'test_data', true,
        'test_id', test_id
      )::jsonb,
      NOW()
    );
  END LOOP;
  
  -- Record test data
  INSERT INTO pipeline_test_data (
    test_id, test_name, test_type, test_video_ids, test_user_id
  ) VALUES (
    test_id, p_test_name, 'integration', test_video_ids, p_user_id
  );
  
  RETURN test_id;
END;
$$;

-- Function to cleanup test data
CREATE OR REPLACE FUNCTION cleanup_test_data(p_test_id UUID)
RETURNS JSON
LANGUAGE plpgsql
AS $$
DECLARE
  test_record RECORD;
  cleanup_count INTEGER := 0;
BEGIN
  -- Get test record
  SELECT * INTO test_record FROM pipeline_test_data WHERE test_id = p_test_id;
  
  IF NOT FOUND THEN
    RETURN json_build_object('success', false, 'error', 'Test ID not found');
  END IF;
  
  -- Clean up related data
  DELETE FROM youtube_transcript_master 
  WHERE video_id = ANY(test_record.test_video_ids);
  
  DELETE FROM article_previews 
  WHERE video_id = ANY(test_record.test_video_ids);
  
  DELETE FROM pipeline_retry_queue 
  WHERE video_id = ANY(test_record.test_video_ids);
  
  DELETE FROM processing_errors 
  WHERE video_id = ANY(test_record.test_video_ids);
  
  DELETE FROM youtube_org_videos 
  WHERE video_id = ANY(test_record.test_video_ids);
  
  GET DIAGNOSTICS cleanup_count = ROW_COUNT;
  
  -- Mark test as cleaned up
  UPDATE pipeline_test_data 
  SET cleaned_up_at = NOW() 
  WHERE test_id = p_test_id;
  
  RETURN json_build_object(
    'success', true,
    'test_id', p_test_id,
    'videos_cleaned', cleanup_count,
    'timestamp', NOW()
  );
END;
$$;

-- =============================================================================
-- STEP 2: CREATE UNIT TESTS
-- =============================================================================

-- Test transcript quality assessment
CREATE OR REPLACE FUNCTION test_transcript_quality_assessment()
RETURNS TABLE(
  test_case TEXT,
  expected_result TEXT,
  actual_result TEXT,
  status TEXT
)
LANGUAGE plpgsql
AS $$
DECLARE
  test_result NUMERIC(3,2);
BEGIN
  -- Test Case 1: High quality transcript
  test_result := assess_transcript_quality(
    'This is a comprehensive transcript with detailed content and proper formatting. It contains substantial information that would be valuable for article generation.',
    'youtube_captions'
  );
  
  RETURN QUERY SELECT 
    'High Quality Transcript'::TEXT,
    '> 0.8'::TEXT,
    test_result::TEXT,
    CASE WHEN test_result > 0.8 THEN 'PASS' ELSE 'FAIL' END::TEXT;
  
  -- Test Case 2: Fallback transcript
  test_result := assess_transcript_quality(
    '[FALLBACK] Video analysis for test_video',
    'fallback'
  );
  
  RETURN QUERY SELECT 
    'Fallback Transcript'::TEXT,
    '< 0.4'::TEXT,
    test_result::TEXT,
    CASE WHEN test_result < 0.4 THEN 'PASS' ELSE 'FAIL' END::TEXT;
  
  -- Test Case 3: Empty transcript
  test_result := assess_transcript_quality('', 'auto_generated');
  
  RETURN QUERY SELECT 
    'Empty Transcript'::TEXT,
    '< 0.2'::TEXT,
    test_result::TEXT,
    CASE WHEN test_result < 0.2 THEN 'PASS' ELSE 'FAIL' END::TEXT;
  
  -- Test Case 4: Medium quality auto-generated
  test_result := assess_transcript_quality(
    'Auto generated transcript with some content but not perfect quality',
    'auto_generated'
  );
  
  RETURN QUERY SELECT 
    'Auto-generated Medium'::TEXT,
    '0.4 - 0.8'::TEXT,
    test_result::TEXT,
    CASE WHEN test_result BETWEEN 0.4 AND 0.8 THEN 'PASS' ELSE 'FAIL' END::TEXT;
END;
$$;

-- Test pipeline stage advancement
CREATE OR REPLACE FUNCTION test_pipeline_stage_advancement()
RETURNS TABLE(
  test_case TEXT,
  expected_stage TEXT,
  actual_stage TEXT,
  status TEXT
)
LANGUAGE plpgsql
AS $$
DECLARE
  test_id UUID;
  test_video_id TEXT;
  current_stage TEXT;
  advancement_result JSON;
BEGIN
  -- Setup test data
  test_id := create_test_video_data('Pipeline Stage Test', NULL, 1);
  SELECT test_video_ids[1] INTO test_video_id FROM pipeline_test_data WHERE test_id = test_id;
  
  -- Test Case 1: Advance from detected to transcript_pending
  SELECT advance_pipeline_stage(test_video_id, 'transcript_pending') INTO advancement_result;
  SELECT pipeline_stage INTO current_stage FROM youtube_org_videos WHERE video_id = test_video_id;
  
  RETURN QUERY SELECT 
    'Detected → Transcript Pending'::TEXT,
    'transcript_pending'::TEXT,
    current_stage::TEXT,
    CASE WHEN current_stage = 'transcript_pending' THEN 'PASS' ELSE 'FAIL' END::TEXT;
  
  -- Test Case 2: Advance to processing state
  SELECT advance_pipeline_stage(test_video_id, 'transcript_processing') INTO advancement_result;
  SELECT pipeline_stage INTO current_stage FROM youtube_org_videos WHERE video_id = test_video_id;
  
  RETURN QUERY SELECT 
    'Transcript Processing'::TEXT,
    'transcript_processing'::TEXT,
    current_stage::TEXT,
    CASE WHEN current_stage = 'transcript_processing' THEN 'PASS' ELSE 'FAIL' END::TEXT;
  
  -- Test Case 3: Advance to completed
  SELECT advance_pipeline_stage(test_video_id, 'transcript_completed') INTO advancement_result;
  SELECT pipeline_stage INTO current_stage FROM youtube_org_videos WHERE video_id = test_video_id;
  
  RETURN QUERY SELECT 
    'Transcript Completed'::TEXT,
    'transcript_completed'::TEXT,
    current_stage::TEXT,
    CASE WHEN current_stage = 'transcript_completed' THEN 'PASS' ELSE 'FAIL' END::TEXT;
  
  -- Cleanup
  PERFORM cleanup_test_data(test_id);
END;
$$;

-- Test retry mechanism
CREATE OR REPLACE FUNCTION test_retry_mechanism()
RETURNS TABLE(
  test_case TEXT,
  expected_result TEXT,
  actual_result TEXT,
  status TEXT
)
LANGUAGE plpgsql
AS $$
DECLARE
  test_id UUID;
  test_video_id TEXT;
  retry_id UUID;
  retry_count INTEGER;
BEGIN
  -- Setup test data
  test_id := create_test_video_data('Retry Mechanism Test', NULL, 1);
  SELECT test_video_ids[1] INTO test_video_id FROM pipeline_test_data WHERE test_id = test_id;
  
  -- Test Case 1: Add to retry queue
  retry_id := add_to_retry_queue(
    test_video_id,
    'transcript_extraction',
    'Test error message',
    '{"test": true}'::jsonb
  );
  
  RETURN QUERY SELECT 
    'Add to Retry Queue'::TEXT,
    'UUID returned'::TEXT,
    CASE WHEN retry_id IS NOT NULL THEN 'UUID: ' || retry_id::TEXT ELSE 'NULL' END::TEXT,
    CASE WHEN retry_id IS NOT NULL THEN 'PASS' ELSE 'FAIL' END::TEXT;
  
  -- Test Case 2: Check retry count increments
  retry_id := add_to_retry_queue(
    test_video_id,
    'transcript_extraction',
    'Second test error',
    '{"test": true}'::jsonb
  );
  
  SELECT retry_count INTO retry_count 
  FROM pipeline_retry_queue 
  WHERE video_id = test_video_id 
  ORDER BY created_at DESC 
  LIMIT 1;
  
  RETURN QUERY SELECT 
    'Retry Count Increment'::TEXT,
    '2'::TEXT,
    retry_count::TEXT,
    CASE WHEN retry_count = 2 THEN 'PASS' ELSE 'FAIL' END::TEXT;
  
  -- Cleanup
  PERFORM cleanup_test_data(test_id);
END;
$$;

-- =============================================================================
-- STEP 3: CREATE INTEGRATION TESTS
-- =============================================================================

-- Test complete pipeline flow
CREATE OR REPLACE FUNCTION test_complete_pipeline_flow()
RETURNS TABLE(
  step_name TEXT,
  expected_outcome TEXT,
  actual_outcome TEXT,
  status TEXT,
  details JSONB
)
LANGUAGE plpgsql
AS $$
DECLARE
  test_id UUID;
  test_video_ids TEXT[];
  orchestration_result JSON;
  stage_counts JSON;
BEGIN
  -- Setup test data
  test_id := create_test_video_data('Complete Pipeline Flow Test', NULL, 5);
  SELECT test_video_ids INTO test_video_ids FROM pipeline_test_data WHERE test_id = test_id;
  
  -- Step 1: Initial state check
  SELECT json_object_agg(pipeline_stage, stage_count) INTO stage_counts
  FROM (
    SELECT pipeline_stage, COUNT(*) as stage_count
    FROM youtube_org_videos 
    WHERE video_id = ANY(test_video_ids)
    GROUP BY pipeline_stage
  ) stages;
  
  RETURN QUERY SELECT 
    'Initial State'::TEXT,
    'All videos in detected stage'::TEXT,
    'detected: ' || COALESCE((stage_counts->>'detected')::TEXT, '0'),
    CASE WHEN (stage_counts->>'detected')::INTEGER = 5 THEN 'PASS' ELSE 'FAIL' END::TEXT,
    stage_counts;
  
  -- Step 2: Run pipeline orchestration
  SELECT orchestrate_complete_pipeline() INTO orchestration_result;
  
  RETURN QUERY SELECT 
    'Pipeline Orchestration'::TEXT,
    'Success = true'::TEXT,
    'Success = ' || (orchestration_result->>'success')::TEXT,
    CASE WHEN (orchestration_result->>'success')::BOOLEAN THEN 'PASS' ELSE 'FAIL' END::TEXT,
    orchestration_result::JSONB;
  
  -- Step 3: Check stage progression
  SELECT json_object_agg(pipeline_stage, stage_count) INTO stage_counts
  FROM (
    SELECT pipeline_stage, COUNT(*) as stage_count
    FROM youtube_org_videos 
    WHERE video_id = ANY(test_video_ids)
    GROUP BY pipeline_stage
  ) stages;
  
  RETURN QUERY SELECT 
    'Stage Progression'::TEXT,
    'Videos advanced from detected'::TEXT,
    stage_counts::TEXT,
    CASE WHEN COALESCE((stage_counts->>'detected')::INTEGER, 0) < 5 THEN 'PASS' ELSE 'FAIL' END::TEXT,
    stage_counts;
  
  -- Step 4: Check transcript creation
  RETURN QUERY SELECT 
    'Transcript Creation'::TEXT,
    'Transcripts created for test videos'::TEXT,
    (SELECT COUNT(*)::TEXT FROM youtube_transcript_master WHERE video_id = ANY(test_video_ids)),
    CASE WHEN (SELECT COUNT(*) FROM youtube_transcript_master WHERE video_id = ANY(test_video_ids)) > 0 
         THEN 'PASS' ELSE 'FAIL' END::TEXT,
    json_build_object('transcript_count', (SELECT COUNT(*) FROM youtube_transcript_master WHERE video_id = ANY(test_video_ids)));
  
  -- Step 5: Check article preview creation
  RETURN QUERY SELECT 
    'Article Preview Creation'::TEXT,
    'Article previews created'::TEXT,
    (SELECT COUNT(*)::TEXT FROM article_previews WHERE video_id = ANY(test_video_ids)),
    CASE WHEN (SELECT COUNT(*) FROM article_previews WHERE video_id = ANY(test_video_ids)) > 0 
         THEN 'PASS' ELSE 'FAIL' END::TEXT,
    json_build_object('preview_count', (SELECT COUNT(*) FROM article_previews WHERE video_id = ANY(test_video_ids)));
  
  -- Cleanup
  PERFORM cleanup_test_data(test_id);
END;
$$;

-- Test error handling and recovery
CREATE OR REPLACE FUNCTION test_error_handling()
RETURNS TABLE(
  test_case TEXT,
  expected_behavior TEXT,
  actual_behavior TEXT,
  status TEXT
)
LANGUAGE plpgsql
AS $$
DECLARE
  test_id UUID;
  test_video_id TEXT;
  error_result JSON;
  retry_count INTEGER;
BEGIN
  -- Setup test data
  test_id := create_test_video_data('Error Handling Test', NULL, 1);
  SELECT test_video_ids[1] INTO test_video_id FROM pipeline_test_data WHERE test_id = test_id;
  
  -- Test Case 1: Simulate pipeline stage error
  BEGIN
    SELECT advance_pipeline_stage(test_video_id, 'invalid_stage') INTO error_result;
  EXCEPTION WHEN OTHERS THEN
    error_result := json_build_object('success', false, 'error', SQLERRM);
  END;
  
  RETURN QUERY SELECT 
    'Invalid Stage Error'::TEXT,
    'Error handled gracefully'::TEXT,
    CASE WHEN (error_result->>'success')::BOOLEAN IS FALSE THEN 'Error handled' ELSE 'No error' END::TEXT,
    CASE WHEN (error_result->>'success')::BOOLEAN IS FALSE THEN 'PASS' ELSE 'FAIL' END::TEXT;
  
  -- Test Case 2: Test retry queue on failure
  PERFORM add_to_retry_queue(test_video_id, 'transcript_extraction', 'Simulated failure');
  
  SELECT COUNT(*) INTO retry_count 
  FROM pipeline_retry_queue 
  WHERE video_id = test_video_id;
  
  RETURN QUERY SELECT 
    'Retry Queue Addition'::TEXT,
    'Retry added on failure'::TEXT,
    retry_count::TEXT || ' retries queued',
    CASE WHEN retry_count > 0 THEN 'PASS' ELSE 'FAIL' END::TEXT;
  
  -- Test Case 3: Test error severity classification
  RETURN QUERY SELECT 
    'Error Classification'::TEXT,
    'Proper severity assigned'::TEXT,
    classify_error_severity('quota exceeded error'),
    CASE WHEN classify_error_severity('quota exceeded error') = 'critical' THEN 'PASS' ELSE 'FAIL' END::TEXT;
  
  -- Cleanup
  PERFORM cleanup_test_data(test_id);
END;
$$;

-- =============================================================================
-- STEP 4: CREATE PERFORMANCE TESTS
-- =============================================================================

-- Test batch processing performance
CREATE OR REPLACE FUNCTION test_batch_processing_performance()
RETURNS TABLE(
  metric_name TEXT,
  expected_value TEXT,
  actual_value TEXT,
  status TEXT
)
LANGUAGE plpgsql
AS $$
DECLARE
  test_id UUID;
  start_time TIMESTAMP WITH TIME ZONE;
  end_time TIMESTAMP WITH TIME ZONE;
  processing_duration INTERVAL;
  batch_result JSON;
  processed_count INTEGER;
BEGIN
  -- Setup larger test dataset
  test_id := create_test_video_data('Performance Test', NULL, 20);
  
  -- Test batch processing performance
  start_time := NOW();
  SELECT process_pipeline_batch(20) INTO batch_result;
  end_time := NOW();
  
  processing_duration := end_time - start_time;
  processed_count := (batch_result->>'processed_count')::INTEGER;
  
  -- Performance metrics
  RETURN QUERY SELECT 
    'Processing Duration'::TEXT,
    '< 30 seconds'::TEXT,
    EXTRACT(EPOCH FROM processing_duration)::TEXT || ' seconds',
    CASE WHEN processing_duration < INTERVAL '30 seconds' THEN 'PASS' ELSE 'FAIL' END::TEXT;
  
  RETURN QUERY SELECT 
    'Throughput'::TEXT,
    '> 0.5 videos/second'::TEXT,
    (processed_count / GREATEST(EXTRACT(EPOCH FROM processing_duration), 1))::TEXT || ' videos/second',
    CASE WHEN (processed_count / GREATEST(EXTRACT(EPOCH FROM processing_duration), 1)) > 0.5 
         THEN 'PASS' ELSE 'FAIL' END::TEXT;
  
  RETURN QUERY SELECT 
    'Videos Processed'::TEXT,
    '> 0'::TEXT,
    processed_count::TEXT,
    CASE WHEN processed_count > 0 THEN 'PASS' ELSE 'FAIL' END::TEXT;
  
  -- Cleanup
  PERFORM cleanup_test_data(test_id);
END;
$$;

-- =============================================================================
-- STEP 5: CREATE COMPREHENSIVE TEST SUITE RUNNER
-- =============================================================================

CREATE OR REPLACE FUNCTION run_complete_test_suite()
RETURNS TABLE(
  test_category TEXT,
  test_name TEXT,
  status TEXT,
  details TEXT
)
LANGUAGE plpgsql
AS $$
DECLARE
  test_start_time TIMESTAMP WITH TIME ZONE;
  total_tests INTEGER := 0;
  passed_tests INTEGER := 0;
  failed_tests INTEGER := 0;
BEGIN
  test_start_time := NOW();
  
  -- Header
  RETURN QUERY SELECT 
    'SYSTEM'::TEXT, 
    'Pipeline Test Suite Started'::TEXT, 
    'INFO'::TEXT, 
    'Started at: ' || test_start_time::TEXT;
  
  -- Unit Tests
  RETURN QUERY SELECT 
    'UNIT TESTS'::TEXT,
    'Transcript Quality Assessment'::TEXT,
    CASE WHEN (SELECT COUNT(*) FROM test_transcript_quality_assessment() WHERE status = 'FAIL') = 0 
         THEN 'PASS' ELSE 'FAIL' END::TEXT,
    (SELECT string_agg(test_case || ': ' || status, ', ') FROM test_transcript_quality_assessment());
  
  RETURN QUERY SELECT 
    'UNIT TESTS'::TEXT,
    'Pipeline Stage Advancement'::TEXT,
    CASE WHEN (SELECT COUNT(*) FROM test_pipeline_stage_advancement() WHERE status = 'FAIL') = 0 
         THEN 'PASS' ELSE 'FAIL' END::TEXT,
    (SELECT string_agg(test_case || ': ' || status, ', ') FROM test_pipeline_stage_advancement());
  
  RETURN QUERY SELECT 
    'UNIT TESTS'::TEXT,
    'Retry Mechanism'::TEXT,
    CASE WHEN (SELECT COUNT(*) FROM test_retry_mechanism() WHERE status = 'FAIL') = 0 
         THEN 'PASS' ELSE 'FAIL' END::TEXT,
    (SELECT string_agg(test_case || ': ' || status, ', ') FROM test_retry_mechanism());
  
  -- Integration Tests
  RETURN QUERY SELECT 
    'INTEGRATION TESTS'::TEXT,
    'Complete Pipeline Flow'::TEXT,
    CASE WHEN (SELECT COUNT(*) FROM test_complete_pipeline_flow() WHERE status = 'FAIL') = 0 
         THEN 'PASS' ELSE 'FAIL' END::TEXT,
    (SELECT string_agg(step_name || ': ' || status, ', ') FROM test_complete_pipeline_flow());
  
  RETURN QUERY SELECT 
    'INTEGRATION TESTS'::TEXT,
    'Error Handling'::TEXT,
    CASE WHEN (SELECT COUNT(*) FROM test_error_handling() WHERE status = 'FAIL') = 0 
         THEN 'PASS' ELSE 'FAIL' END::TEXT,
    (SELECT string_agg(test_case || ': ' || status, ', ') FROM test_error_handling());
  
  -- Performance Tests
  RETURN QUERY SELECT 
    'PERFORMANCE TESTS'::TEXT,
    'Batch Processing Performance'::TEXT,
    CASE WHEN (SELECT COUNT(*) FROM test_batch_processing_performance() WHERE status = 'FAIL') = 0 
         THEN 'PASS' ELSE 'FAIL' END::TEXT,
    (SELECT string_agg(metric_name || ': ' || status, ', ') FROM test_batch_processing_performance());
  
  -- Summary
  SELECT 
    COUNT(*),
    COUNT(CASE WHEN status = 'PASS' THEN 1 END),
    COUNT(CASE WHEN status = 'FAIL' THEN 1 END)
  INTO total_tests, passed_tests, failed_tests
  FROM run_complete_test_suite() 
  WHERE test_category != 'SYSTEM';
  
  RETURN QUERY SELECT 
    'SUMMARY'::TEXT,
    'Test Results'::TEXT,
    CASE WHEN failed_tests = 0 THEN 'ALL PASSED' ELSE 'SOME FAILED' END::TEXT,
    format('Total: %s, Passed: %s, Failed: %s, Duration: %s', 
           total_tests, passed_tests, failed_tests, 
           (NOW() - test_start_time)::TEXT);
END;
$$;

-- =============================================================================
-- STEP 6: CREATE VALIDATION FUNCTIONS
-- =============================================================================

-- Validate system configuration
CREATE OR REPLACE FUNCTION validate_system_configuration()
RETURNS TABLE(
  component TEXT,
  status TEXT,
  details TEXT
)
LANGUAGE sql
STABLE
AS $$
  -- Check database schema
  SELECT 
    'Database Schema'::TEXT,
    CASE WHEN EXISTS (
      SELECT 1 FROM information_schema.tables 
      WHERE table_name IN ('youtube_org_videos', 'article_previews', 'youtube_transcript_master', 'pipeline_retry_queue')
    ) THEN 'OK' ELSE 'ERROR' END::TEXT,
    'Core tables: ' || (
      SELECT string_agg(table_name, ', ') 
      FROM information_schema.tables 
      WHERE table_name IN ('youtube_org_videos', 'article_previews', 'youtube_transcript_master', 'pipeline_retry_queue')
    )::TEXT
  
  UNION ALL
  
  -- Check cron jobs
  SELECT 
    'Cron Jobs'::TEXT,
    CASE WHEN EXISTS (
      SELECT 1 FROM cron.job WHERE active = true AND command LIKE '%youtube%'
    ) THEN 'OK' ELSE 'WARNING' END::TEXT,
    'Active YouTube cron jobs: ' || (
      SELECT COUNT(*)::TEXT FROM cron.job WHERE active = true AND command LIKE '%youtube%'
    )
  
  UNION ALL
  
  -- Check functions
  SELECT 
    'Pipeline Functions'::TEXT,
    CASE WHEN EXISTS (
      SELECT 1 FROM information_schema.routines 
      WHERE routine_name IN ('orchestrate_complete_pipeline', 'execute_pipeline_stage', 'process_pipeline_batch')
    ) THEN 'OK' ELSE 'ERROR' END::TEXT,
    'Core functions available'::TEXT;
$$;

-- =============================================================================
-- STEP 7: GRANT PERMISSIONS
-- =============================================================================

GRANT EXECUTE ON FUNCTION create_test_video_data(TEXT, UUID, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION cleanup_test_data(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION run_complete_test_suite() TO authenticated;
GRANT EXECUTE ON FUNCTION validate_system_configuration() TO authenticated;

-- =============================================================================
-- VERIFICATION - RUN THE COMPLETE TEST SUITE
-- =============================================================================

-- Run system validation
SELECT 'SYSTEM VALIDATION' as test_phase, * FROM validate_system_configuration();

-- Run complete test suite
SELECT 'COMPLETE TEST SUITE' as test_phase, * FROM run_complete_test_suite();