-- Phase 2: Real Transcript Implementation
-- This script updates the database schema and functions to support real transcript extraction

-- =============================================================================
-- STEP 1: UPDATE TRANSCRIPT TABLE SCHEMA
-- =============================================================================

-- Add confidence and quality tracking to transcript table
ALTER TABLE youtube_transcript_master 
ADD COLUMN IF NOT EXISTS confidence NUMERIC(3,2) DEFAULT 0.5,
ADD COLUMN IF NOT EXISTS extraction_method TEXT DEFAULT 'fallback',
ADD COLUMN IF NOT EXISTS quality_score NUMERIC(3,2) DEFAULT 0.5,
ADD COLUMN IF NOT EXISTS extraction_attempts INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_extraction_attempt TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS extraction_error TEXT;

-- Add index for performance
CREATE INDEX IF NOT EXISTS idx_transcript_quality 
ON youtube_transcript_master(quality_score, confidence);

CREATE INDEX IF NOT EXISTS idx_transcript_method 
ON youtube_transcript_master(extraction_method);

-- =============================================================================
-- STEP 2: CREATE TRANSCRIPT QUALITY ASSESSMENT FUNCTION
-- =============================================================================

CREATE OR REPLACE FUNCTION assess_transcript_quality(
  p_transcript TEXT,
  p_extraction_method TEXT
)
RETURNS NUMERIC(3,2)
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  quality_score NUMERIC(3,2) := 0.5;
  word_count INTEGER;
  char_count INTEGER;
BEGIN
  -- Handle null or empty transcript
  IF p_transcript IS NULL OR LENGTH(p_transcript) < 50 THEN
    RETURN 0.1;
  END IF;
  
  char_count := LENGTH(p_transcript);
  word_count := array_length(string_to_array(p_transcript, ' '), 1);
  
  -- Base score by extraction method
  CASE p_extraction_method
    WHEN 'youtube_captions' THEN quality_score := 0.9;
    WHEN 'auto_generated' THEN quality_score := 0.7;
    WHEN 'third_party' THEN quality_score := 0.8;
    WHEN 'enhanced_fallback' THEN quality_score := 0.4;
    WHEN 'fallback' THEN quality_score := 0.2;
    ELSE quality_score := 0.3;
  END CASE;
  
  -- Adjust for content length
  IF char_count > 500 THEN quality_score := quality_score + 0.1; END IF;
  IF char_count > 1500 THEN quality_score := quality_score + 0.1; END IF;
  IF word_count > 100 THEN quality_score := quality_score + 0.05; END IF;
  IF word_count > 300 THEN quality_score := quality_score + 0.05; END IF;
  
  -- Penalize fallback indicators
  IF p_transcript LIKE '%[FALLBACK]%' THEN 
    quality_score := LEAST(quality_score, 0.3);
  END IF;
  
  -- Penalize very short content
  IF char_count < 100 THEN 
    quality_score := quality_score * 0.5;
  END IF;
  
  -- Ensure score is between 0 and 1
  RETURN LEAST(GREATEST(quality_score, 0.0), 1.0);
END;
$$;

-- =============================================================================
-- STEP 3: CREATE REAL TRANSCRIPT EXTRACTION FUNCTION
-- =============================================================================

CREATE OR REPLACE FUNCTION extract_real_transcript(
  p_video_id TEXT,
  p_user_id UUID DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  existing_transcript RECORD;
  transcript_result JSON;
  quality_score NUMERIC(3,2);
  should_extract BOOLEAN := FALSE;
BEGIN
  -- Check if we already have a high-quality transcript
  SELECT * INTO existing_transcript
  FROM youtube_transcript_master 
  WHERE video_id = p_video_id
  ORDER BY quality_score DESC
  LIMIT 1;
  
  -- Determine if we should extract
  IF existing_transcript IS NULL THEN
    should_extract := TRUE;
  ELSIF existing_transcript.quality_score < 0.7 THEN
    should_extract := TRUE;
  ELSIF existing_transcript.extraction_method = 'fallback' THEN
    should_extract := TRUE;
  ELSIF existing_transcript.last_extraction_attempt < NOW() - INTERVAL '7 days' THEN
    should_extract := TRUE;
  END IF;
  
  IF NOT should_extract THEN
    RETURN json_build_object(
      'success', true,
      'action', 'skipped',
      'reason', 'high_quality_transcript_exists',
      'existing_quality', existing_transcript.quality_score
    );
  END IF;
  
  -- Log extraction attempt
  UPDATE youtube_transcript_master 
  SET 
    extraction_attempts = COALESCE(extraction_attempts, 0) + 1,
    last_extraction_attempt = NOW()
  WHERE video_id = p_video_id;
  
  -- Note: Actual transcript extraction happens in the Edge Function
  -- This function just manages the database side
  
  transcript_result := json_build_object(
    'success', true,
    'action', 'extraction_queued',
    'video_id', p_video_id,
    'previous_quality', COALESCE(existing_transcript.quality_score, 0.0)
  );
  
  RETURN transcript_result;
END;
$$;

-- =============================================================================
-- STEP 4: CREATE TRANSCRIPT UPDATE FUNCTION (FOR EDGE FUNCTION TO CALL)
-- =============================================================================

CREATE OR REPLACE FUNCTION update_transcript_from_extraction(
  p_video_id TEXT,
  p_transcript TEXT,
  p_extraction_method TEXT,
  p_confidence NUMERIC(3,2),
  p_language TEXT DEFAULT 'en',
  p_error_message TEXT DEFAULT NULL,
  p_user_id UUID DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  quality_score NUMERIC(3,2);
  result JSON;
BEGIN
  -- Calculate quality score
  quality_score := assess_transcript_quality(p_transcript, p_extraction_method);
  
  -- Insert or update transcript
  INSERT INTO youtube_transcript_master (
    video_id,
    language,
    transcript,
    source,
    confidence,
    extraction_method,
    quality_score,
    extraction_error,
    user_id,
    created_at,
    updated_at
  ) VALUES (
    p_video_id,
    p_language,
    p_transcript,
    p_extraction_method,
    p_confidence,
    p_extraction_method,
    quality_score,
    p_error_message,
    p_user_id,
    NOW(),
    NOW()
  )
  ON CONFLICT (video_id) DO UPDATE SET
    transcript = CASE 
      -- Only update if new quality is better
      WHEN quality_score > youtube_transcript_master.quality_score THEN p_transcript
      ELSE youtube_transcript_master.transcript
    END,
    language = CASE 
      WHEN quality_score > youtube_transcript_master.quality_score THEN p_language
      ELSE youtube_transcript_master.language
    END,
    confidence = CASE 
      WHEN quality_score > youtube_transcript_master.quality_score THEN p_confidence
      ELSE youtube_transcript_master.confidence
    END,
    extraction_method = p_extraction_method,
    quality_score = GREATEST(quality_score, youtube_transcript_master.quality_score),
    extraction_error = p_error_message,
    last_extraction_attempt = NOW(),
    updated_at = NOW();
  
  result := json_build_object(
    'success', true,
    'video_id', p_video_id,
    'quality_score', quality_score,
    'extraction_method', p_extraction_method,
    'transcript_length', LENGTH(p_transcript)
  );
  
  RETURN result;
END;
$$;

-- =============================================================================
-- STEP 5: CREATE TRANSCRIPT QUALITY MONITORING FUNCTIONS
-- =============================================================================

CREATE OR REPLACE FUNCTION get_transcript_quality_report()
RETURNS TABLE(
  quality_tier TEXT,
  count BIGINT,
  percentage NUMERIC(5,2),
  avg_confidence NUMERIC(5,2),
  extraction_methods TEXT
)
LANGUAGE sql
STABLE
AS $$
  WITH quality_tiers AS (
    SELECT 
      video_id,
      CASE 
        WHEN quality_score >= 0.8 THEN 'High Quality (0.8+)'
        WHEN quality_score >= 0.6 THEN 'Medium Quality (0.6-0.8)'
        WHEN quality_score >= 0.4 THEN 'Low Quality (0.4-0.6)'
        ELSE 'Poor Quality (<0.4)'
      END as tier,
      quality_score,
      confidence,
      extraction_method
    FROM youtube_transcript_master
  ),
  total_count AS (
    SELECT COUNT(*) as total FROM quality_tiers
  )
  SELECT 
    qt.tier,
    COUNT(*) as count,
    ROUND(COUNT(*) * 100.0 / tc.total, 2) as percentage,
    ROUND(AVG(qt.confidence), 2) as avg_confidence,
    string_agg(DISTINCT qt.extraction_method, ', ') as extraction_methods
  FROM quality_tiers qt
  CROSS JOIN total_count tc
  GROUP BY qt.tier, tc.total
  ORDER BY 
    CASE qt.tier
      WHEN 'High Quality (0.8+)' THEN 1
      WHEN 'Medium Quality (0.6-0.8)' THEN 2
      WHEN 'Low Quality (0.4-0.6)' THEN 3
      WHEN 'Poor Quality (<0.4)' THEN 4
    END;
$$;

CREATE OR REPLACE FUNCTION get_low_quality_transcripts(p_limit INTEGER DEFAULT 10)
RETURNS TABLE(
  video_id TEXT,
  quality_score NUMERIC(3,2),
  extraction_method TEXT,
  transcript_preview TEXT,
  last_attempt TIMESTAMP WITH TIME ZONE,
  attempts INTEGER
)
LANGUAGE sql
STABLE
AS $$
  SELECT 
    t.video_id,
    t.quality_score,
    t.extraction_method,
    LEFT(t.transcript, 100) || '...' as transcript_preview,
    t.last_extraction_attempt,
    t.extraction_attempts
  FROM youtube_transcript_master t
  WHERE t.quality_score < 0.6
  ORDER BY t.quality_score ASC, t.last_extraction_attempt ASC
  LIMIT p_limit;
$$;

-- =============================================================================
-- STEP 6: GRANT PERMISSIONS
-- =============================================================================

GRANT EXECUTE ON FUNCTION assess_transcript_quality(TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION extract_real_transcript(TEXT, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION update_transcript_from_extraction(TEXT, TEXT, TEXT, NUMERIC, TEXT, TEXT, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_transcript_quality_report() TO authenticated;
GRANT EXECUTE ON FUNCTION get_low_quality_transcripts(INTEGER) TO authenticated;

-- =============================================================================
-- STEP 7: UPDATE EXISTING TRANSCRIPTS WITH QUALITY SCORES
-- =============================================================================

-- Update quality scores for existing transcripts
UPDATE youtube_transcript_master 
SET 
  quality_score = assess_transcript_quality(transcript, COALESCE(extraction_method, source)),
  extraction_method = COALESCE(extraction_method, source),
  confidence = CASE 
    WHEN confidence IS NULL THEN 0.5
    ELSE confidence
  END
WHERE quality_score IS NULL;

-- =============================================================================
-- STEP 8: CREATE INDEXES FOR PERFORMANCE
-- =============================================================================

CREATE INDEX IF NOT EXISTS idx_transcript_quality_score 
ON youtube_transcript_master(quality_score DESC);

CREATE INDEX IF NOT EXISTS idx_transcript_extraction_attempts 
ON youtube_transcript_master(extraction_attempts, last_extraction_attempt);

CREATE INDEX IF NOT EXISTS idx_transcript_user_id 
ON youtube_transcript_master(user_id) WHERE user_id IS NOT NULL;

-- =============================================================================
-- VERIFICATION QUERIES
-- =============================================================================

-- Check the update results
SELECT 
  'TRANSCRIPT QUALITY UPDATE' as check_type,
  COUNT(*) as total_transcripts,
  COUNT(CASE WHEN quality_score >= 0.8 THEN 1 END) as high_quality,
  COUNT(CASE WHEN quality_score < 0.4 THEN 1 END) as poor_quality,
  ROUND(AVG(quality_score), 3) as avg_quality_score
FROM youtube_transcript_master;

-- Show quality distribution
SELECT * FROM get_transcript_quality_report();

-- Show worst transcripts that need improvement
SELECT * FROM get_low_quality_transcripts(5);