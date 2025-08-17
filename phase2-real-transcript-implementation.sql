-- Phase 2: Real Transcript Implementation
-- This script implements real transcript extraction with quality tracking

-- =============================================================================
-- STEP 1: ENHANCE TRANSCRIPT MASTER TABLE
-- =============================================================================

-- Add quality tracking columns to youtube_transcript_master
ALTER TABLE youtube_transcript_master
ADD COLUMN IF NOT EXISTS quality_score NUMERIC(3,2) DEFAULT 0.0,
ADD COLUMN IF NOT EXISTS source TEXT DEFAULT 'fallback',
ADD COLUMN IF NOT EXISTS confidence NUMERIC(3,2) DEFAULT 0.0,
ADD COLUMN IF NOT EXISTS processing_duration_ms INTEGER,
ADD COLUMN IF NOT EXISTS retry_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_retry_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS extraction_method TEXT DEFAULT 'unknown';

-- Update existing data to have valid source values before adding constraints
UPDATE youtube_transcript_master
SET 
  source = CASE 
    WHEN source IS NULL THEN 'fallback'
    WHEN source = '' THEN 'fallback'
    WHEN source NOT IN ('youtube_captions', 'youtube_auto', 'third_party', 'assemblyai', 'openai_whisper', 'fallback') THEN 'fallback'
    ELSE source
  END,
  quality_score = CASE 
    WHEN quality_score IS NULL THEN 0.3
    ELSE quality_score
  END,
  confidence = CASE 
    WHEN confidence IS NULL THEN 0.3
    ELSE confidence
  END
WHERE source IS NULL OR source = '' OR source NOT IN ('youtube_captions', 'youtube_auto', 'third_party', 'assemblyai', 'openai_whisper', 'fallback');

-- Add constraints for quality score (using proper PostgreSQL syntax)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'valid_quality_score' AND table_name = 'youtube_transcript_master') THEN
        ALTER TABLE youtube_transcript_master ADD CONSTRAINT valid_quality_score CHECK (quality_score >= 0.0 AND quality_score <= 1.0);
    END IF;
END $$;

DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'valid_confidence' AND table_name = 'youtube_transcript_master') THEN
        ALTER TABLE youtube_transcript_master ADD CONSTRAINT valid_confidence CHECK (confidence >= 0.0 AND confidence <= 1.0);
    END IF;
END $$;

-- Add constraint for valid sources
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'valid_transcript_source' AND table_name = 'youtube_transcript_master') THEN
        ALTER TABLE youtube_transcript_master ADD CONSTRAINT valid_transcript_source CHECK (source IN ('youtube_captions', 'youtube_auto', 'third_party', 'assemblyai', 'openai_whisper', 'fallback'));
    END IF;
END $$;

-- =============================================================================
-- STEP 2: CREATE TRANSCRIPT QUALITY ASSESSMENT FUNCTION
-- =============================================================================

CREATE OR REPLACE FUNCTION assess_transcript_quality(
  p_transcript TEXT,
  p_source TEXT DEFAULT 'fallback'
)
RETURNS NUMERIC(3,2)
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  base_score NUMERIC(3,2) := 0.0;
  quality_multiplier NUMERIC(3,2) := 1.0;
  word_count INTEGER;
  has_punctuation BOOLEAN;
  has_capitalization BOOLEAN;
  has_numbers BOOLEAN;
  final_score NUMERIC(3,2);
BEGIN
  -- Check for empty or very short transcripts
  IF p_transcript IS NULL OR LENGTH(p_transcript) < 10 THEN
    RETURN 0.0;
  END IF;

  -- Base score by source
  CASE p_source
    WHEN 'youtube_captions' THEN base_score := 0.9;
    WHEN 'youtube_auto' THEN base_score := 0.7;
    WHEN 'third_party' THEN base_score := 0.8;
    WHEN 'assemblyai' THEN base_score := 0.85;
    WHEN 'openai_whisper' THEN base_score := 0.8;
    WHEN 'fallback' THEN base_score := 0.3;
    ELSE base_score := 0.5;
  END CASE;

  -- Analyze content quality
  word_count := array_length(regexp_split_to_array(p_transcript, '\s+'), 1);
  has_punctuation := p_transcript ~ '[.!?]';
  has_capitalization := p_transcript ~ '[A-Z]';
  has_numbers := p_transcript ~ '\d';

  -- Adjust quality multiplier based on content characteristics
  IF word_count > 50 THEN quality_multiplier := quality_multiplier + 0.1; END IF;
  IF word_count > 100 THEN quality_multiplier := quality_multiplier + 0.1; END IF;
  IF has_punctuation THEN quality_multiplier := quality_multiplier + 0.1; END IF;
  IF has_capitalization THEN quality_multiplier := quality_multiplier + 0.05; END IF;
  IF has_numbers THEN quality_multiplier := quality_multiplier + 0.05; END IF;

  -- Penalize for common fallback indicators
  IF p_transcript LIKE '%[FALLBACK]%' THEN quality_multiplier := quality_multiplier * 0.5; END IF;
  IF p_transcript LIKE '%[ERROR]%' THEN quality_multiplier := quality_multiplier * 0.3; END IF;
  IF LENGTH(p_transcript) < 50 THEN quality_multiplier := quality_multiplier * 0.7; END IF;

  -- Calculate final score
  final_score := LEAST(1.0, base_score * quality_multiplier);
  
  RETURN ROUND(final_score, 2);
END;
$$;

-- =============================================================================
-- STEP 3: CREATE TRANSCRIPT EXTRACTION QUEUE
-- =============================================================================

-- Create table for managing transcript extraction queue
CREATE TABLE IF NOT EXISTS transcript_extraction_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id TEXT NOT NULL,
  user_id UUID,
  priority INTEGER DEFAULT 5, -- 1=highest, 10=lowest
  status TEXT DEFAULT 'pending',
  extraction_method TEXT DEFAULT 'auto',
  retry_count INTEGER DEFAULT 0,
  max_retries INTEGER DEFAULT 3,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  scheduled_for TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  error_message TEXT,
  processing_duration_ms INTEGER
);

-- Add constraints to queue table
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'valid_queue_status' AND table_name = 'transcript_extraction_queue') THEN
        ALTER TABLE transcript_extraction_queue ADD CONSTRAINT valid_queue_status CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'retry'));
    END IF;
END $$;

DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'valid_priority' AND table_name = 'transcript_extraction_queue') THEN
        ALTER TABLE transcript_extraction_queue ADD CONSTRAINT valid_priority CHECK (priority >= 1 AND priority <= 10);
    END IF;
END $$;

DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'valid_retry_count' AND table_name = 'transcript_extraction_queue') THEN
        ALTER TABLE transcript_extraction_queue ADD CONSTRAINT valid_retry_count CHECK (retry_count >= 0);
    END IF;
END $$;

-- Create indexes for queue performance
CREATE INDEX IF NOT EXISTS idx_transcript_queue_status ON transcript_extraction_queue(status);
CREATE INDEX IF NOT EXISTS idx_transcript_queue_scheduled ON transcript_extraction_queue(scheduled_for);
CREATE INDEX IF NOT EXISTS idx_transcript_queue_priority ON transcript_extraction_queue(priority);
CREATE INDEX IF NOT EXISTS idx_transcript_queue_video ON transcript_extraction_queue(video_id);

-- =============================================================================
-- STEP 4: CREATE TRANSCRIPT EXTRACTION FUNCTIONS
-- =============================================================================

-- Function to add video to transcript extraction queue
CREATE OR REPLACE FUNCTION queue_transcript_extraction(
  p_video_id TEXT,
  p_user_id UUID DEFAULT NULL,
  p_priority INTEGER DEFAULT 5,
  p_extraction_method TEXT DEFAULT 'auto'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  queue_id UUID;
BEGIN
  -- Check if video already exists in queue
  IF EXISTS (
    SELECT 1 FROM transcript_extraction_queue 
    WHERE video_id = p_video_id AND status IN ('pending', 'processing')
  ) THEN
    RAISE EXCEPTION 'Video % is already queued for transcript extraction', p_video_id;
  END IF;

  -- Add to queue
  INSERT INTO transcript_extraction_queue (
    video_id, user_id, priority, extraction_method
  ) VALUES (
    p_video_id, p_user_id, p_priority, p_extraction_method
  ) RETURNING id INTO queue_id;

  RETURN queue_id;
END;
$$;

-- Function to get next batch of videos for transcript extraction
CREATE OR REPLACE FUNCTION get_transcript_extraction_batch(
  p_batch_size INTEGER DEFAULT 10,
  p_max_retries INTEGER DEFAULT 3
)
RETURNS TABLE(
  queue_id UUID,
  video_id TEXT,
  user_id UUID,
  priority INTEGER,
  extraction_method TEXT
)
LANGUAGE sql
STABLE
AS $$
  SELECT 
    id as queue_id,
    video_id,
    user_id,
    priority,
    extraction_method
  FROM transcript_extraction_queue
  WHERE status = 'pending'
    AND scheduled_for <= NOW()
    AND retry_count < p_max_retries
  ORDER BY priority ASC, created_at ASC
  LIMIT p_batch_size;
$$;

-- Function to mark transcript extraction as started
CREATE OR REPLACE FUNCTION start_transcript_extraction(p_queue_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  updated_count INTEGER;
BEGIN
  UPDATE transcript_extraction_queue
  SET 
    status = 'processing',
    started_at = NOW()
  WHERE id = p_queue_id
    AND status = 'pending';

  GET DIAGNOSTICS updated_count = ROW_COUNT;
  RETURN updated_count > 0;
END;
$$;

-- Function to complete transcript extraction
CREATE OR REPLACE FUNCTION complete_transcript_extraction(
  p_queue_id UUID,
  p_transcript TEXT,
  p_language TEXT DEFAULT 'en',
  p_source TEXT DEFAULT 'fallback',
  p_confidence NUMERIC(3,2) DEFAULT 0.0,
  p_error_message TEXT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  queue_record RECORD;
  quality_score NUMERIC(3,2);
  processing_duration_ms INTEGER;
  result JSON;
BEGIN
  -- Get queue record
  SELECT * INTO queue_record
  FROM transcript_extraction_queue
  WHERE id = p_queue_id;

  IF NOT FOUND THEN
    RETURN json_build_object('success', false, 'error', 'Queue record not found');
  END IF;

  -- Calculate processing duration
  processing_duration_ms := EXTRACT(EPOCH FROM (NOW() - queue_record.started_at)) * 1000;

  -- Calculate quality score
  quality_score := assess_transcript_quality(p_transcript, p_source);

  -- Update queue status
  UPDATE transcript_extraction_queue
  SET 
    status = CASE WHEN p_error_message IS NULL THEN 'completed' ELSE 'failed' END,
    completed_at = NOW(),
    error_message = p_error_message,
    processing_duration_ms = processing_duration_ms
  WHERE id = p_queue_id;

  -- Store transcript if successful
  IF p_error_message IS NULL THEN
    INSERT INTO youtube_transcript_master (
      video_id, language, transcript, source, confidence, quality_score,
      processing_duration_ms, extraction_method, created_at, updated_at
    ) VALUES (
      queue_record.video_id, p_language, p_transcript, p_source, p_confidence, quality_score,
      processing_duration_ms, queue_record.extraction_method, NOW(), NOW()
    ) ON CONFLICT (video_id, language) DO UPDATE SET
      transcript = EXCLUDED.transcript,
      source = EXCLUDED.source,
      confidence = EXCLUDED.confidence,
      quality_score = EXCLUDED.quality_score,
      processing_duration_ms = EXCLUDED.processing_duration_ms,
      extraction_method = EXCLUDED.extraction_method,
      updated_at = NOW();
  END IF;

  result := json_build_object(
    'success', p_error_message IS NULL,
    'queue_id', p_queue_id,
    'video_id', queue_record.video_id,
    'quality_score', quality_score,
    'processing_duration_ms', processing_duration_ms,
    'error_message', p_error_message
  );

  RETURN result;
END;
$$;

-- Function to retry failed transcript extractions
CREATE OR REPLACE FUNCTION retry_failed_transcript_extractions(
  p_hours_ago INTEGER DEFAULT 1
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  retry_count INTEGER;
BEGIN
  UPDATE transcript_extraction_queue
  SET 
    status = 'pending',
    retry_count = retry_count + 1,
    scheduled_for = NOW() + (INTERVAL '1 hour' * retry_count),
    error_message = NULL
  WHERE status = 'failed'
    AND retry_count < max_retries
    AND completed_at < NOW() - INTERVAL '1 hour' * p_hours_ago;

  GET DIAGNOSTICS retry_count = ROW_COUNT;
  RETURN retry_count;
END;
$$;

-- =============================================================================
-- STEP 5: CREATE TRANSCRIPT QUALITY MONITORING
-- =============================================================================

-- Function to get transcript quality report
CREATE OR REPLACE FUNCTION get_transcript_quality_report(
  p_days INTEGER DEFAULT 7
)
RETURNS TABLE(
  source TEXT,
  total_transcripts BIGINT,
  avg_quality_score NUMERIC(5,2),
  high_quality_count BIGINT,
  low_quality_count BIGINT,
  avg_processing_duration_ms INTEGER
)
LANGUAGE sql
STABLE
AS $$
  SELECT 
    source,
    COUNT(*) as total_transcripts,
    ROUND(AVG(quality_score), 2) as avg_quality_score,
    COUNT(CASE WHEN quality_score >= 0.7 THEN 1 END) as high_quality_count,
    COUNT(CASE WHEN quality_score < 0.4 THEN 1 END) as low_quality_count,
    ROUND(AVG(processing_duration_ms))::INTEGER as avg_processing_duration_ms
  FROM youtube_transcript_master
  WHERE created_at >= NOW() - INTERVAL '1 day' * p_days
  GROUP BY source
  ORDER BY avg_quality_score DESC;
$$;

-- Function to get low quality transcripts for re-processing
CREATE OR REPLACE FUNCTION get_low_quality_transcripts(
  p_quality_threshold NUMERIC(3,2) DEFAULT 0.4,
  p_limit INTEGER DEFAULT 10
)
RETURNS TABLE(
  video_id TEXT,
  quality_score NUMERIC(3,2),
  source TEXT,
  transcript_preview TEXT
)
LANGUAGE sql
STABLE
AS $$
  SELECT 
    video_id,
    quality_score,
    source,
    LEFT(transcript, 100) || '...' as transcript_preview
  FROM youtube_transcript_master
  WHERE quality_score < p_quality_threshold
    AND source != 'fallback' -- Don't re-process fallbacks
  ORDER BY quality_score ASC, created_at DESC
  LIMIT p_limit;
$$;

-- =============================================================================
-- STEP 6: CREATE AUTOMATIC TRANSCRIPT EXTRACTION TRIGGER
-- =============================================================================

-- Function to automatically queue new videos for transcript extraction
CREATE OR REPLACE FUNCTION auto_queue_transcript_extraction()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  -- When a new video is added to youtube_org_videos
  IF TG_OP = 'INSERT' THEN
    -- Queue for transcript extraction if no transcript exists
    IF NOT EXISTS (
      SELECT 1 FROM youtube_transcript_master WHERE video_id = NEW.video_id
    ) THEN
      PERFORM queue_transcript_extraction(
        NEW.video_id,
        NEW.user_id,
        5, -- Medium priority
        'auto'
      );
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- Create trigger for automatic transcript extraction
DROP TRIGGER IF EXISTS trigger_auto_queue_transcript ON youtube_org_videos;
CREATE TRIGGER trigger_auto_queue_transcript
  AFTER INSERT ON youtube_org_videos
  FOR EACH ROW
  EXECUTE FUNCTION auto_queue_transcript_extraction();

-- =============================================================================
-- STEP 7: UPDATE EXISTING TRANSCRIPTS WITH QUALITY SCORES
-- =============================================================================

-- Update existing transcripts with quality scores
UPDATE youtube_transcript_master
SET 
  quality_score = assess_transcript_quality(transcript, COALESCE(source, 'fallback')),
  confidence = CASE 
    WHEN source = 'youtube_captions' THEN 0.9
    WHEN source = 'youtube_auto' THEN 0.7
    WHEN source = 'third_party' THEN 0.8
    WHEN source = 'fallback' THEN 0.3
    ELSE 0.5
  END
WHERE quality_score IS NULL OR quality_score = 0.0;

-- =============================================================================
-- STEP 8: GRANT PERMISSIONS
-- =============================================================================

GRANT EXECUTE ON FUNCTION assess_transcript_quality(TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION queue_transcript_extraction(TEXT, UUID, INTEGER, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION get_transcript_extraction_batch(INTEGER, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION start_transcript_extraction(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION complete_transcript_extraction(UUID, TEXT, TEXT, TEXT, NUMERIC, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION retry_failed_transcript_extractions(INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION get_transcript_quality_report(INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION get_low_quality_transcripts(NUMERIC, INTEGER) TO authenticated;

-- =============================================================================
-- VERIFICATION QUERIES
-- =============================================================================

-- Check transcript quality distribution
SELECT 
  'TRANSCRIPT QUALITY DISTRIBUTION' as report_type,
  source,
  COUNT(*) as total,
  ROUND(AVG(quality_score), 2) as avg_quality,
  COUNT(CASE WHEN quality_score >= 0.7 THEN 1 END) as high_quality,
  COUNT(CASE WHEN quality_score < 0.4 THEN 1 END) as low_quality
FROM youtube_transcript_master
GROUP BY source
ORDER BY avg_quality DESC;

-- Check queue status
SELECT 
  'QUEUE STATUS' as report_type,
  status,
  COUNT(*) as count,
  COUNT(CASE WHEN retry_count > 0 THEN 1 END) as with_retries
FROM transcript_extraction_queue
GROUP BY status;

-- Show low quality transcripts that need attention
SELECT 
  'LOW QUALITY TRANSCRIPTS' as report_type,
  video_id,
  quality_score,
  source,
  LEFT(transcript, 50) || '...' as preview
FROM youtube_transcript_master
WHERE quality_score < 0.4
ORDER BY quality_score ASC
LIMIT 5;
