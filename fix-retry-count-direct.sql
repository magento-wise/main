-- Direct fix for retry_count ambiguity
-- Force recreate the function with correct syntax

-- First, drop the function completely
DROP FUNCTION IF EXISTS retry_failed_transcript_extractions(INTEGER);

-- Now recreate it with the correct syntax
CREATE FUNCTION retry_failed_transcript_extractions(p_retry_limit INTEGER DEFAULT 1)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_retry_count INTEGER := 0;
BEGIN
  UPDATE youtube_org_videos
  SET pipeline_stage = 'transcript_pending', pipeline_progress = 10
  WHERE pipeline_stage = 'failed';

  GET DIAGNOSTICS v_retry_count = ROW_COUNT;

  RETURN v_retry_count;
END;
$$;

-- Test the function to make sure it works
SELECT retry_failed_transcript_extractions(1);
