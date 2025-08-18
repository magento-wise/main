-- Phase 5: Unified Pipeline Implementation with Error Handling
-- This script creates a robust, error-resistant pipeline system

-- =============================================================================
-- STEP 1: CREATE COMPREHENSIVE ERROR HANDLING SYSTEM
-- =============================================================================

-- Enhance processing_errors table
ALTER TABLE processing_errors 
ADD COLUMN IF NOT EXISTS severity TEXT DEFAULT 'info',
ADD COLUMN IF NOT EXISTS retry_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS retry_after TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS resolved_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS context JSONB DEFAULT '{}';

-- Add severity constraint
ALTER TABLE processing_errors 
ADD CONSTRAINT IF NOT EXISTS valid_severity 
CHECK (severity IN ('info', 'warning', 'error', 'critical'));

-- Create error classification function
CREATE OR REPLACE FUNCTION classify_error_severity(p_error_message TEXT)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
  -- Critical errors
  IF p_error_message LIKE '%quota%exceeded%' 
     OR p_error_message LIKE '%authentication%failed%'
     OR p_error_message LIKE '%connection%timeout%' THEN
    RETURN 'critical';
  END IF;
  
  -- Regular errors
  IF p_error_message LIKE '%error%' 
     OR p_error_message LIKE '%failed%'
     OR p_error_message LIKE '%exception%' THEN
    RETURN 'error';
  END IF;
  
  -- Warnings
  IF p_error_message LIKE '%warning%' 
     OR p_error_message LIKE '%retry%'
     OR p_error_message LIKE '%fallback%' THEN
    RETURN 'warning';
  END IF;
  
  -- Default to info
  RETURN 'info';
END;
$$;

-- =============================================================================
-- STEP 2: CREATE RETRY MECHANISM SYSTEM
-- =============================================================================

CREATE TABLE IF NOT EXISTS pipeline_retry_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id TEXT NOT NULL,
  operation_type TEXT NOT NULL, -- 'transcript_extraction', 'preview_generation', etc.
  retry_count INTEGER DEFAULT 0,
  max_retries INTEGER DEFAULT 3,
  next_retry_at TIMESTAMP WITH TIME ZONE,
  last_error TEXT,
  context JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT valid_operation_types CHECK (operation_type IN (
    'youtube_monitoring', 'transcript_extraction', 'preview_generation', 
    'article_generation', 'content_analysis'
  ))
);

CREATE INDEX IF NOT EXISTS idx_retry_queue_next_retry 
ON pipeline_retry_queue(next_retry_at) WHERE next_retry_at IS NOT NULL;

CREATE OR REPLACE FUNCTION add_to_retry_queue(
  p_video_id TEXT,
  p_operation_type TEXT,
  p_error_message TEXT,
  p_context JSONB DEFAULT NULL,
  p_max_retries INTEGER DEFAULT 3
)
RETURNS UUID
LANGUAGE plpgsql
AS $$
DECLARE
  retry_id UUID;
  current_retry_count INTEGER;
  next_retry_delay INTERVAL;
BEGIN
  -- Get current retry count for this video/operation
  SELECT COALESCE(retry_count, 0) INTO current_retry_count
  FROM pipeline_retry_queue 
  WHERE video_id = p_video_id AND operation_type = p_operation_type
  ORDER BY created_at DESC
  LIMIT 1;
  
  current_retry_count := current_retry_count + 1;
  
  -- Calculate exponential backoff delay
  next_retry_delay := INTERVAL '5 minutes' * (2 ^ LEAST(current_retry_count - 1, 5));
  
  -- Insert retry record
  INSERT INTO pipeline_retry_queue (
    video_id, operation_type, retry_count, max_retries,
    next_retry_at, last_error, context
  ) VALUES (
    p_video_id, p_operation_type, current_retry_count, p_max_retries,
    NOW() + next_retry_delay, p_error_message, p_context
  ) RETURNING id INTO retry_id;
  
  -- Log the retry
  INSERT INTO processing_errors (
    error_type, error_message, video_id, severity, retry_count, context
  ) VALUES (
    'retry_scheduled', 
    'Operation ' || p_operation_type || ' scheduled for retry #' || current_retry_count || ': ' || p_error_message,
    p_video_id,
    classify_error_severity(p_error_message),
    current_retry_count,
    p_context
  );
  
  RETURN retry_id;
END;
$$;

-- =============================================================================
-- STEP 3: CREATE ROBUST PIPELINE EXECUTION ENGINE
-- =============================================================================

CREATE OR REPLACE FUNCTION execute_pipeline_stage(
  p_video_id TEXT,
  p_stage TEXT,
  p_user_id UUID DEFAULT NULL,
  p_context JSONB DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  result JSON;
  error_message TEXT;
  stage_start_time TIMESTAMP WITH TIME ZONE;
  execution_duration INTERVAL;
BEGIN
  stage_start_time := NOW();
  
  BEGIN
    -- Update stage to processing
    PERFORM advance_pipeline_stage(
      p_video_id, 
      p_stage || '_processing',
      json_build_object('started_at', stage_start_time)::jsonb
    );
    
    -- Execute stage-specific logic
    CASE p_stage
      WHEN 'transcript' THEN
        -- Trigger transcript extraction
        PERFORM extract_real_transcript(p_video_id, p_user_id);
        
      WHEN 'preview' THEN
        -- Ensure article preview exists
        INSERT INTO article_previews (
          video_id, user_id, customer_id, suggested_title, summary, strategic_value, status
        )
        SELECT 
          p_video_id, p_user_id, p_user_id::text,
          COALESCE(v.metadata->>'title', 'Video Analysis'),
          COALESCE(t.transcript, 'Content analysis in progress...'),
          CASE 
            WHEN t.quality_score >= 0.8 THEN 'high'
            WHEN t.quality_score >= 0.5 THEN 'medium'
            ELSE 'low'
          END,
          'pending'
        FROM youtube_org_videos v
        LEFT JOIN youtube_transcript_master t ON v.video_id = t.video_id
        WHERE v.video_id = p_video_id
          AND NOT EXISTS (SELECT 1 FROM article_previews WHERE video_id = p_video_id);
          
      WHEN 'article' THEN
        -- Mark as ready for article generation
        UPDATE article_previews 
        SET status = 'approved'
        WHERE video_id = p_video_id AND user_id = p_user_id;
        
      ELSE
        RAISE EXCEPTION 'Unknown pipeline stage: %', p_stage;
    END CASE;
    
    execution_duration := NOW() - stage_start_time;
    
    -- Mark stage as completed
    PERFORM advance_pipeline_stage(
      p_video_id,
      p_stage || '_completed',
      json_build_object(
        'completed_at', NOW(),
        'duration_seconds', EXTRACT(EPOCH FROM execution_duration)
      )::jsonb
    );
    
    result := json_build_object(
      'success', true,
      'video_id', p_video_id,
      'stage', p_stage,
      'duration_seconds', EXTRACT(EPOCH FROM execution_duration),
      'completed_at', NOW()
    );
    
  EXCEPTION WHEN OTHERS THEN
    error_message := SQLERRM;
    execution_duration := NOW() - stage_start_time;
    
    -- Mark stage as error
    PERFORM advance_pipeline_stage(
      p_video_id,
      'error',
      json_build_object(
        'error', error_message,
        'failed_stage', p_stage,
        'duration_seconds', EXTRACT(EPOCH FROM execution_duration)
      )::jsonb,
      error_message
    );
    
    -- Add to retry queue if appropriate
    IF p_stage IN ('transcript', 'preview') THEN
      PERFORM add_to_retry_queue(
        p_video_id,
        p_stage || '_extraction',
        error_message,
        p_context
      );
    END IF;
    
    result := json_build_object(
      'success', false,
      'video_id', p_video_id,
      'stage', p_stage,
      'error', error_message,
      'duration_seconds', EXTRACT(EPOCH FROM execution_duration),
      'retry_scheduled', true
    );
  END;
  
  RETURN result;
END;
$$;

-- =============================================================================
-- STEP 4: CREATE INTELLIGENT BATCH PROCESSOR
-- =============================================================================

CREATE OR REPLACE FUNCTION process_pipeline_batch(
  p_batch_size INTEGER DEFAULT 10,
  p_user_id UUID DEFAULT NULL,
  p_priority_stage TEXT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  video_record RECORD;
  stage_results JSON[] := '{}';
  batch_result JSON;
  processed_count INTEGER := 0;
  error_count INTEGER := 0;
  stage_to_process TEXT;
BEGIN
  -- Process videos in priority order
  FOR video_record IN
    SELECT 
      v.video_id,
      v.user_id,
      v.pipeline_stage,
      v.last_pipeline_update,
      CASE v.pipeline_stage
        WHEN 'detected' THEN 1
        WHEN 'transcript_pending' THEN 2
        WHEN 'transcript_completed' THEN 3
        WHEN 'preview_pending' THEN 4
        WHEN 'preview_completed' THEN 5
        ELSE 10
      END as priority
    FROM youtube_org_videos v
    WHERE (p_user_id IS NULL OR v.user_id = p_user_id)
      AND (p_priority_stage IS NULL OR v.pipeline_stage = p_priority_stage)
      AND v.pipeline_stage NOT IN ('article_completed', 'rejected', 'error')
      AND v.pipeline_stage NOT LIKE '%_processing'
      -- Don't process recently updated videos (avoid race conditions)
      AND v.last_pipeline_update < NOW() - INTERVAL '5 minutes'
    ORDER BY priority ASC, v.last_pipeline_update ASC
    LIMIT p_batch_size
  LOOP
    -- Determine next stage to process
    stage_to_process := CASE video_record.pipeline_stage
      WHEN 'detected' THEN 'transcript'
      WHEN 'transcript_pending' THEN 'transcript'
      WHEN 'transcript_completed' THEN 'preview'
      WHEN 'preview_pending' THEN 'preview'
      WHEN 'preview_completed' THEN NULL -- Wait for user action
      ELSE NULL
    END;
    
    IF stage_to_process IS NOT NULL THEN
      -- Execute the stage
      SELECT execute_pipeline_stage(
        video_record.video_id,
        stage_to_process,
        video_record.user_id,
        json_build_object('batch_processing', true)::jsonb
      ) INTO batch_result;
      
      stage_results := array_append(stage_results, batch_result);
      processed_count := processed_count + 1;
      
      IF NOT (batch_result->>'success')::boolean THEN
        error_count := error_count + 1;
      END IF;
    END IF;
  END LOOP;
  
  RETURN json_build_object(
    'success', true,
    'processed_count', processed_count,
    'error_count', error_count,
    'batch_size', p_batch_size,
    'stage_results', stage_results,
    'timestamp', NOW()
  );
END;
$$;

-- =============================================================================
-- STEP 5: CREATE RETRY PROCESSOR
-- =============================================================================

CREATE OR REPLACE FUNCTION process_retry_queue(p_max_retries INTEGER DEFAULT 10)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  retry_record RECORD;
  retry_results JSON[] := '{}';
  processed_count INTEGER := 0;
  success_count INTEGER := 0;
  result JSON;
BEGIN
  -- Process ready retries
  FOR retry_record IN
    SELECT *
    FROM pipeline_retry_queue
    WHERE next_retry_at <= NOW()
      AND retry_count < max_retries
    ORDER BY next_retry_at ASC
    LIMIT p_max_retries
  LOOP
    BEGIN
      -- Try to execute the operation again
      CASE retry_record.operation_type
        WHEN 'transcript_extraction' THEN
          SELECT execute_pipeline_stage(
            retry_record.video_id, 'transcript'
          ) INTO result;
          
        WHEN 'preview_generation' THEN
          SELECT execute_pipeline_stage(
            retry_record.video_id, 'preview'
          ) INTO result;
          
        ELSE
          result := json_build_object(
            'success', false,
            'error', 'Unknown operation type: ' || retry_record.operation_type
          );
      END CASE;
      
      retry_results := array_append(retry_results, result);
      processed_count := processed_count + 1;
      
      IF (result->>'success')::boolean THEN
        success_count := success_count + 1;
        -- Remove from retry queue
        DELETE FROM pipeline_retry_queue WHERE id = retry_record.id;
      ELSE
        -- Update retry record with new attempt
        UPDATE pipeline_retry_queue 
        SET 
          retry_count = retry_count + 1,
          next_retry_at = CASE 
            WHEN retry_count + 1 >= max_retries THEN NULL
            ELSE NOW() + INTERVAL '10 minutes' * (2 ^ (retry_count + 1))
          END,
          last_error = result->>'error',
          updated_at = NOW()
        WHERE id = retry_record.id;
      END IF;
      
    EXCEPTION WHEN OTHERS THEN
      -- Log the retry failure
      INSERT INTO processing_errors (
        error_type, error_message, video_id, severity
      ) VALUES (
        'retry_failed',
        'Retry failed for ' || retry_record.operation_type || ': ' || SQLERRM,
        retry_record.video_id,
        'error'
      );
    END;
  END LOOP;
  
  -- Clean up exhausted retries
  DELETE FROM pipeline_retry_queue 
  WHERE retry_count >= max_retries;
  
  RETURN json_build_object(
    'success', true,
    'processed_retries', processed_count,
    'successful_retries', success_count,
    'retry_results', retry_results,
    'timestamp', NOW()
  );
END;
$$;

-- =============================================================================
-- STEP 6: CREATE MASTER PIPELINE ORCHESTRATOR
-- =============================================================================

CREATE OR REPLACE FUNCTION orchestrate_complete_pipeline(
  p_user_id UUID DEFAULT NULL,
  p_force_processing BOOLEAN DEFAULT FALSE
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  lock_acquired BOOLEAN;
  process_id TEXT;
  orchestration_results JSON[] := '{}';
  batch_result JSON;
  retry_result JSON;
  health_check JSON;
  final_result JSON;
BEGIN
  -- Generate unique process ID
  process_id := 'orchestrator_' || extract(epoch from now()) || '_' || random();
  
  -- Try to acquire orchestration lock
  lock_acquired := acquire_pipeline_lock('pipeline_orchestration', process_id, 45);
  
  IF NOT lock_acquired AND NOT p_force_processing THEN
    RETURN json_build_object(
      'success', false,
      'reason', 'Pipeline orchestration already running',
      'timestamp', NOW()
    );
  END IF;
  
  BEGIN
    -- Step 1: Process retry queue first
    SELECT process_retry_queue(5) INTO retry_result;
    orchestration_results := array_append(orchestration_results, 
      json_build_object('step', 'retry_processing', 'result', retry_result)
    );
    
    -- Step 2: Process new videos (detected stage)
    SELECT process_pipeline_batch(10, p_user_id, 'detected') INTO batch_result;
    orchestration_results := array_append(orchestration_results, 
      json_build_object('step', 'new_videos', 'result', batch_result)
    );
    
    -- Step 3: Process transcript pending
    SELECT process_pipeline_batch(8, p_user_id, 'transcript_pending') INTO batch_result;
    orchestration_results := array_append(orchestration_results, 
      json_build_object('step', 'transcript_pending', 'result', batch_result)
    );
    
    -- Step 4: Process transcript completed
    SELECT process_pipeline_batch(6, p_user_id, 'transcript_completed') INTO batch_result;
    orchestration_results := array_append(orchestration_results, 
      json_build_object('step', 'transcript_completed', 'result', batch_result)
    );
    
    -- Step 5: Run health check
    SELECT get_processing_health() INTO health_check;
    
    final_result := json_build_object(
      'success', true,
      'process_id', process_id,
      'user_id', p_user_id,
      'orchestration_steps', orchestration_results,
      'health_check', health_check,
      'timestamp', NOW()
    );
    
  EXCEPTION WHEN OTHERS THEN
    final_result := json_build_object(
      'success', false,
      'process_id', process_id,
      'error', SQLERRM,
      'partial_results', orchestration_results,
      'timestamp', NOW()
    );
  END;
  
  -- Always release the lock
  IF lock_acquired THEN
    PERFORM release_pipeline_lock('pipeline_orchestration', process_id);
  END IF;
  
  -- Log orchestration completion
  INSERT INTO processing_errors (
    error_type, error_message, severity, context
  ) VALUES (
    'orchestration_completed',
    'Pipeline orchestration completed with ' || 
    CASE WHEN (final_result->>'success')::boolean THEN 'SUCCESS' ELSE 'ERRORS' END,
    CASE WHEN (final_result->>'success')::boolean THEN 'info' ELSE 'error' END,
    final_result
  );
  
  RETURN final_result;
END;
$$;

-- =============================================================================
-- STEP 7: CREATE EDGE FUNCTION INTEGRATION WRAPPER
-- =============================================================================

CREATE OR REPLACE FUNCTION handle_edge_function_request(
  p_trigger_type TEXT,
  p_payload JSONB DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  result JSON;
  user_id UUID;
BEGIN
  -- Extract user ID from payload if provided
  user_id := (p_payload->>'user_id')::UUID;
  
  -- Route based on trigger type
  CASE p_trigger_type
    WHEN 'cron_scheduled' THEN
      -- Regular scheduled processing
      SELECT orchestrate_complete_pipeline(NULL, FALSE) INTO result;
      
    WHEN 'user_requested' THEN
      -- User-specific processing
      SELECT orchestrate_complete_pipeline(user_id, FALSE) INTO result;
      
    WHEN 'emergency_processing' THEN
      -- Force processing (bypass locks)
      SELECT orchestrate_complete_pipeline(user_id, TRUE) INTO result;
      
    WHEN 'transcript_callback' THEN
      -- Handle transcript extraction completion
      IF p_payload ? 'video_id' THEN
        SELECT update_transcript_from_extraction(
          p_payload->>'video_id',
          p_payload->>'transcript',
          p_payload->>'extraction_method',
          (p_payload->>'confidence')::NUMERIC,
          COALESCE(p_payload->>'language', 'en'),
          p_payload->>'error_message',
          user_id
        ) INTO result;
      ELSE
        result := json_build_object('success', false, 'error', 'Missing video_id in payload');
      END IF;
      
    ELSE
      result := json_build_object(
        'success', false, 
        'error', 'Unknown trigger type: ' || p_trigger_type
      );
  END CASE;
  
  RETURN result;
END;
$$;

-- =============================================================================
-- STEP 8: GRANT PERMISSIONS
-- =============================================================================

GRANT EXECUTE ON FUNCTION execute_pipeline_stage(TEXT, TEXT, UUID, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION process_pipeline_batch(INTEGER, UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION process_retry_queue(INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION orchestrate_complete_pipeline(UUID, BOOLEAN) TO authenticated;
GRANT EXECUTE ON FUNCTION handle_edge_function_request(TEXT, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION add_to_retry_queue(TEXT, TEXT, TEXT, JSONB, INTEGER) TO authenticated;

-- =============================================================================
-- STEP 9: CREATE MONITORING AND HEALTH CHECK VIEWS
-- =============================================================================

CREATE OR REPLACE VIEW pipeline_health_dashboard AS
SELECT 
  'Pipeline Status Overview' as metric_type,
  json_build_object(
    'videos_by_stage', (
      SELECT json_object_agg(pipeline_stage, stage_count)
      FROM (
        SELECT pipeline_stage, COUNT(*) as stage_count
        FROM youtube_org_videos 
        GROUP BY pipeline_stage
      ) stage_summary
    ),
    'retry_queue_status', (
      SELECT json_build_object(
        'pending_retries', COUNT(*),
        'exhausted_retries', (SELECT COUNT(*) FROM pipeline_retry_queue WHERE retry_count >= max_retries)
      )
      FROM pipeline_retry_queue 
      WHERE next_retry_at > NOW()
    ),
    'recent_errors', (
      SELECT COUNT(*) FROM processing_errors 
      WHERE created_at > NOW() - INTERVAL '1 hour' AND severity IN ('error', 'critical')
    ),
    'processing_locks', (
      SELECT COUNT(*) FROM pipeline_locks WHERE expires_at > NOW()
    ),
    'last_orchestration', (
      SELECT MAX(created_at) FROM processing_errors 
      WHERE error_type = 'orchestration_completed'
    )
  ) as dashboard_data;

-- =============================================================================
-- VERIFICATION QUERIES
-- =============================================================================

-- Test the unified pipeline
SELECT 
  'UNIFIED PIPELINE TEST' as check_type,
  orchestrate_complete_pipeline() as test_result;

-- Check health status
SELECT * FROM pipeline_health_dashboard;

-- Show retry queue status
SELECT 
  'RETRY QUEUE STATUS' as check_type,
  COUNT(*) as total_retries,
  COUNT(CASE WHEN next_retry_at <= NOW() THEN 1 END) as ready_retries,
  COUNT(CASE WHEN retry_count >= max_retries THEN 1 END) as exhausted_retries
FROM pipeline_retry_queue;