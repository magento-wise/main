-- Simple fix for retry_count ambiguity
-- Drop and recreate the function with clear variable naming

DROP FUNCTION IF EXISTS retry_failed_transcript_extractions(INTEGER);

CREATE OR REPLACE FUNCTION retry_failed_transcript_extractions(p_retry_limit INTEGER DEFAULT 1)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_retry_count INTEGER := 0;
BEGIN
  -- Reset videos with failed transcripts for retry
  UPDATE youtube_org_videos
  SET pipeline_stage = 'transcript_pending', pipeline_progress = 10
  WHERE pipeline_stage = 'failed';

  GET DIAGNOSTICS v_retry_count = ROW_COUNT;

  RETURN v_retry_count;
END;
$$;
