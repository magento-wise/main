-- =============================================================================
-- FIX: Retry Count Column Ambiguity
-- =============================================================================
-- Purpose: Fix the ambiguous column reference in retry_failed_transcript_extractions
-- =============================================================================

-- Fix the retry_failed_transcript_extractions function
CREATE OR REPLACE FUNCTION retry_failed_transcript_extractions(p_retry_limit INTEGER DEFAULT 1)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_retry_count INTEGER := 0;
BEGIN
  -- Reset videos with failed transcripts for retry
  -- Note: We're not using any retry_count column from youtube_org_videos
  -- Just resetting failed videos to transcript_pending
  UPDATE youtube_org_videos
  SET pipeline_stage = 'transcript_pending', pipeline_progress = 10
  WHERE pipeline_stage = 'failed';

  GET DIAGNOSTICS v_retry_count = ROW_COUNT;

  RETURN v_retry_count;
END;
$$;

-- Test the fixed function
SELECT retry_failed_transcript_extractions(1);

-- Verify the fix works
SELECT 
  pipeline_stage,
  COUNT(*) as video_count
FROM youtube_org_videos
GROUP BY pipeline_stage
ORDER BY pipeline_stage;
