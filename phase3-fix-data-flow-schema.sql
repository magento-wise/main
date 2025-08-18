-- Phase 3: Fix Data Flow & Schema Consistency
-- This script standardizes ID fields and creates proper pipeline flow

-- =============================================================================
-- STEP 1: ANALYZE CURRENT SCHEMA INCONSISTENCIES
-- =============================================================================

-- Check current ID field inconsistencies
SELECT 
  'CURRENT ID FIELD ANALYSIS' as check_type,
  'youtube_org_videos' as table_name,
  COUNT(*) as total_rows,
  COUNT(DISTINCT organization_id) as unique_org_ids,
  COUNT(DISTINCT created_by_user_id) as unique_user_ids,
  COUNT(CASE WHEN organization_id IS NULL THEN 1 END) as null_org_ids,
  COUNT(CASE WHEN created_by_user_id IS NULL THEN 1 END) as null_user_ids
FROM youtube_org_videos

UNION ALL

SELECT 
  'CURRENT ID FIELD ANALYSIS' as check_type,
  'article_previews' as table_name,
  COUNT(*) as total_rows,
  COUNT(DISTINCT customer_id) as unique_customer_ids,
  COUNT(DISTINCT user_id) as unique_user_ids,
  COUNT(CASE WHEN customer_id IS NULL THEN 1 END) as null_customer_ids,
  COUNT(CASE WHEN user_id IS NULL THEN 1 END) as null_user_ids
FROM article_previews

UNION ALL

SELECT 
  'CURRENT ID FIELD ANALYSIS' as check_type,
  'youtube_transcript_master' as table_name,
  COUNT(*) as total_rows,
  COUNT(DISTINCT user_id) as unique_user_ids,
  0 as unused_field,
  COUNT(CASE WHEN user_id IS NULL THEN 1 END) as null_user_ids,
  0 as unused_field2
FROM youtube_transcript_master;

-- =============================================================================
-- STEP 2: STANDARDIZE USER ID FIELDS
-- =============================================================================

-- Add missing user_id columns where needed
ALTER TABLE youtube_org_videos 
ADD COLUMN IF NOT EXISTS user_id UUID;

ALTER TABLE youtube_transcript_master 
ADD COLUMN IF NOT EXISTS user_id UUID;

-- Add foreign key constraints
ALTER TABLE youtube_org_videos 
ADD CONSTRAINT IF NOT EXISTS fk_youtube_org_videos_user 
FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE article_previews 
ADD CONSTRAINT IF NOT EXISTS fk_article_previews_user 
FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE youtube_transcript_master 
ADD CONSTRAINT IF NOT EXISTS fk_youtube_transcript_user 
FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- =============================================================================
-- STEP 3: CREATE ID STANDARDIZATION FUNCTION
-- =============================================================================

CREATE OR REPLACE FUNCTION standardize_user_ids()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  youtube_videos_updated INTEGER := 0;
  article_previews_updated INTEGER := 0;
  transcripts_updated INTEGER := 0;
  result JSON;
BEGIN
  -- Fix youtube_org_videos user_id
  UPDATE youtube_org_videos 
  SET user_id = created_by_user_id::uuid 
  WHERE user_id IS NULL 
    AND created_by_user_id IS NOT NULL 
    AND created_by_user_id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
  
  GET DIAGNOSTICS youtube_videos_updated = ROW_COUNT;
  
  -- Fix article_previews customer_id consistency
  UPDATE article_previews 
  SET customer_id = user_id::text 
  WHERE customer_id IS NULL 
    AND user_id IS NOT NULL;
  
  -- Also ensure customer_id matches user_id where both exist
  UPDATE article_previews 
  SET customer_id = user_id::text 
  WHERE customer_id != user_id::text 
    AND user_id IS NOT NULL;
  
  GET DIAGNOSTICS article_previews_updated = ROW_COUNT;
  
  -- Fix youtube_transcript_master user_id from related video
  WITH video_user_mapping AS (
    SELECT DISTINCT video_id, user_id 
    FROM youtube_org_videos 
    WHERE user_id IS NOT NULL
  )
  UPDATE youtube_transcript_master t
  SET user_id = v.user_id
  FROM video_user_mapping v
  WHERE t.video_id = v.video_id 
    AND t.user_id IS NULL;
  
  GET DIAGNOSTICS transcripts_updated = ROW_COUNT;
  
  result := json_build_object(
    'success', true,
    'youtube_videos_updated', youtube_videos_updated,
    'article_previews_updated', article_previews_updated,
    'transcripts_updated', transcripts_updated,
    'timestamp', NOW()
  );
  
  RETURN result;
END;
$$;

-- Run the standardization
SELECT standardize_user_ids();

-- =============================================================================
-- STEP 4: CREATE PROPER FOREIGN KEY RELATIONSHIPS
-- =============================================================================

-- Add video_id foreign key from article_previews to youtube_org_videos
-- First, ensure referential integrity
DELETE FROM article_previews 
WHERE video_id NOT IN (SELECT video_id FROM youtube_org_videos);

-- Add the constraint
ALTER TABLE article_previews 
ADD CONSTRAINT IF NOT EXISTS fk_article_previews_video 
FOREIGN KEY (video_id) REFERENCES youtube_org_videos(video_id) ON DELETE CASCADE;

-- Add video_id foreign key from youtube_transcript_master to youtube_org_videos
-- First, ensure referential integrity
DELETE FROM youtube_transcript_master 
WHERE video_id NOT IN (SELECT video_id FROM youtube_org_videos);

-- Add the constraint
ALTER TABLE youtube_transcript_master 
ADD CONSTRAINT IF NOT EXISTS fk_transcript_video 
FOREIGN KEY (video_id) REFERENCES youtube_org_videos(video_id) ON DELETE CASCADE;

-- =============================================================================
-- STEP 5: CREATE PIPELINE STATUS TRACKING
-- =============================================================================

-- Add pipeline status tracking to youtube_org_videos
ALTER TABLE youtube_org_videos 
ADD COLUMN IF NOT EXISTS pipeline_stage TEXT DEFAULT 'detected',
ADD COLUMN IF NOT EXISTS pipeline_progress JSONB DEFAULT '{}',
ADD COLUMN IF NOT EXISTS last_pipeline_update TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Create pipeline stage enum constraint
ALTER TABLE youtube_org_videos 
ADD CONSTRAINT IF NOT EXISTS valid_pipeline_stages 
CHECK (pipeline_stage IN (
  'detected',           -- Video found by monitoring
  'transcript_pending', -- Queued for transcript extraction
  'transcript_processing', -- Transcript extraction in progress
  'transcript_completed', -- Transcript extracted
  'preview_pending',    -- Queued for article preview generation
  'preview_processing', -- Article preview generation in progress
  'preview_completed',  -- Article preview ready for user review
  'article_pending',    -- Approved for full article generation
  'article_processing', -- Full article generation in progress
  'article_completed',  -- Full article generated
  'rejected',           -- User rejected the suggestion
  'error'              -- Pipeline error occurred
));

-- =============================================================================
-- STEP 6: CREATE PIPELINE ADVANCEMENT FUNCTIONS
-- =============================================================================

CREATE OR REPLACE FUNCTION advance_pipeline_stage(
  p_video_id TEXT,
  p_new_stage TEXT,
  p_progress_data JSONB DEFAULT NULL,
  p_error_message TEXT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  current_record RECORD;
  result JSON;
BEGIN
  -- Get current record
  SELECT * INTO current_record
  FROM youtube_org_videos 
  WHERE video_id = p_video_id;
  
  IF NOT FOUND THEN
    RETURN json_build_object(
      'success', false,
      'error', 'video_not_found',
      'video_id', p_video_id
    );
  END IF;
  
  -- Update pipeline stage
  UPDATE youtube_org_videos 
  SET 
    pipeline_stage = p_new_stage,
    pipeline_progress = COALESCE(p_progress_data, pipeline_progress),
    last_pipeline_update = NOW(),
    last_error_message = p_error_message,
    status = CASE 
      WHEN p_new_stage = 'error' THEN 'error'
      WHEN p_new_stage IN ('article_completed', 'rejected') THEN 'completed'
      ELSE 'processing'
    END
  WHERE video_id = p_video_id;
  
  result := json_build_object(
    'success', true,
    'video_id', p_video_id,
    'previous_stage', current_record.pipeline_stage,
    'new_stage', p_new_stage,
    'updated_at', NOW()
  );
  
  RETURN result;
END;
$$;

CREATE OR REPLACE FUNCTION get_pipeline_status(p_user_id UUID DEFAULT NULL)
RETURNS TABLE(
  stage TEXT,
  count BIGINT,
  percentage NUMERIC(5,2)
)
LANGUAGE sql
STABLE
AS $$
  WITH stage_counts AS (
    SELECT 
      pipeline_stage as stage,
      COUNT(*) as count
    FROM youtube_org_videos
    WHERE p_user_id IS NULL OR user_id = p_user_id
    GROUP BY pipeline_stage
  ),
  total_count AS (
    SELECT SUM(count) as total FROM stage_counts
  )
  SELECT 
    sc.stage,
    sc.count,
    ROUND(sc.count * 100.0 / tc.total, 2) as percentage
  FROM stage_counts sc
  CROSS JOIN total_count tc
  ORDER BY sc.count DESC;
$$;

-- =============================================================================
-- STEP 7: CREATE AUTOMATIC PIPELINE TRIGGERS
-- =============================================================================

CREATE OR REPLACE FUNCTION auto_advance_pipeline()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  -- When a video is first detected
  IF NEW.status = 'pending' AND (OLD IS NULL OR OLD.status != 'pending') THEN
    NEW.pipeline_stage := 'detected';
    NEW.last_pipeline_update := NOW();
  END IF;
  
  -- When video processing completes
  IF NEW.status = 'completed' AND OLD.status != 'completed' THEN
    NEW.pipeline_stage := 'transcript_pending';
    NEW.last_pipeline_update := NOW();
    
    -- Create article preview if it doesn't exist
    INSERT INTO article_previews (
      video_id, user_id, customer_id, suggested_title, summary, strategic_value, status
    )
    SELECT 
      NEW.video_id,
      NEW.user_id,
      NEW.user_id::text,
      COALESCE(NEW.metadata->>'title', 'Video Analysis'),
      'Content analysis completed. Ready for article generation.',
      'medium',
      'pending'
    WHERE NOT EXISTS (
      SELECT 1 FROM article_previews WHERE video_id = NEW.video_id
    );
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create the trigger
DROP TRIGGER IF EXISTS trigger_auto_advance_pipeline ON youtube_org_videos;
CREATE TRIGGER trigger_auto_advance_pipeline
  BEFORE UPDATE ON youtube_org_videos
  FOR EACH ROW
  EXECUTE FUNCTION auto_advance_pipeline();

-- =============================================================================
-- STEP 8: CREATE TRANSCRIPT COMPLETION TRIGGER
-- =============================================================================

CREATE OR REPLACE FUNCTION on_transcript_completion()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  -- When a transcript is created or updated, advance the pipeline
  IF TG_OP = 'INSERT' OR (TG_OP = 'UPDATE' AND NEW.transcript != OLD.transcript) THEN
    UPDATE youtube_org_videos 
    SET 
      pipeline_stage = CASE 
        WHEN NEW.quality_score >= 0.6 THEN 'transcript_completed'
        ELSE 'transcript_processing'
      END,
      last_pipeline_update = NOW()
    WHERE video_id = NEW.video_id;
    
    -- If high quality transcript, advance to preview stage
    IF NEW.quality_score >= 0.6 THEN
      UPDATE youtube_org_videos 
      SET pipeline_stage = 'preview_pending'
      WHERE video_id = NEW.video_id;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create the trigger
DROP TRIGGER IF EXISTS trigger_transcript_completion ON youtube_transcript_master;
CREATE TRIGGER trigger_transcript_completion
  AFTER INSERT OR UPDATE ON youtube_transcript_master
  FOR EACH ROW
  EXECUTE FUNCTION on_transcript_completion();

-- =============================================================================
-- STEP 9: CREATE PREVIEW COMPLETION TRIGGER
-- =============================================================================

CREATE OR REPLACE FUNCTION on_preview_completion()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  -- When an article preview status changes
  IF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status THEN
    UPDATE youtube_org_videos 
    SET 
      pipeline_stage = CASE 
        WHEN NEW.status = 'approved' THEN 'article_pending'
        WHEN NEW.status = 'rejected' THEN 'rejected'
        ELSE 'preview_completed'
      END,
      last_pipeline_update = NOW()
    WHERE video_id = NEW.video_id;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create the trigger
DROP TRIGGER IF EXISTS trigger_preview_completion ON article_previews;
CREATE TRIGGER trigger_preview_completion
  AFTER UPDATE ON article_previews
  FOR EACH ROW
  EXECUTE FUNCTION on_preview_completion();

-- =============================================================================
-- STEP 10: UPDATE EXISTING DATA TO USE NEW PIPELINE
-- =============================================================================

-- Update existing videos to have proper pipeline stages
UPDATE youtube_org_videos 
SET 
  pipeline_stage = CASE 
    WHEN status = 'pending' THEN 'detected'
    WHEN status = 'completed' AND video_id IN (
      SELECT video_id FROM youtube_transcript_master WHERE quality_score >= 0.6
    ) THEN 'transcript_completed'
    WHEN status = 'completed' AND video_id IN (
      SELECT video_id FROM youtube_transcript_master
    ) THEN 'transcript_processing'
    WHEN status = 'completed' THEN 'transcript_pending'
    WHEN status = 'error' THEN 'error'
    ELSE 'detected'
  END,
  last_pipeline_update = NOW()
WHERE pipeline_stage IS NULL OR pipeline_stage = 'detected';

-- =============================================================================
-- STEP 11: CREATE PIPELINE MONITORING FUNCTIONS
-- =============================================================================

CREATE OR REPLACE FUNCTION get_stuck_videos(p_hours INTEGER DEFAULT 24)
RETURNS TABLE(
  video_id TEXT,
  user_id UUID,
  pipeline_stage TEXT,
  hours_stuck NUMERIC,
  last_error TEXT
)
LANGUAGE sql
STABLE
AS $$
  SELECT 
    v.video_id,
    v.user_id,
    v.pipeline_stage,
    EXTRACT(EPOCH FROM (NOW() - v.last_pipeline_update)) / 3600 as hours_stuck,
    v.last_error_message
  FROM youtube_org_videos v
  WHERE v.last_pipeline_update < NOW() - INTERVAL '1 hour' * p_hours
    AND v.pipeline_stage NOT IN ('article_completed', 'rejected', 'error')
  ORDER BY v.last_pipeline_update ASC;
$$;

CREATE OR REPLACE FUNCTION fix_stuck_videos()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  stuck_count INTEGER := 0;
  result JSON;
BEGIN
  -- Reset videos stuck in processing states
  UPDATE youtube_org_videos 
  SET 
    pipeline_stage = 'transcript_pending',
    last_pipeline_update = NOW(),
    last_error_message = 'Reset from stuck state'
  WHERE pipeline_stage IN ('transcript_processing', 'preview_processing', 'article_processing')
    AND last_pipeline_update < NOW() - INTERVAL '2 hours';
  
  GET DIAGNOSTICS stuck_count = ROW_COUNT;
  
  result := json_build_object(
    'success', true,
    'videos_reset', stuck_count,
    'timestamp', NOW()
  );
  
  RETURN result;
END;
$$;

-- =============================================================================
-- STEP 12: GRANT PERMISSIONS
-- =============================================================================

GRANT EXECUTE ON FUNCTION advance_pipeline_stage(TEXT, TEXT, JSONB, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION get_pipeline_status(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_stuck_videos(INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION fix_stuck_videos() TO authenticated;

-- =============================================================================
-- VERIFICATION QUERIES
-- =============================================================================

-- Check the standardization results
SELECT 
  'SCHEMA STANDARDIZATION RESULTS' as check_type,
  (SELECT COUNT(*) FROM youtube_org_videos WHERE user_id IS NOT NULL) as youtube_videos_with_user_id,
  (SELECT COUNT(*) FROM article_previews WHERE customer_id = user_id::text) as consistent_customer_ids,
  (SELECT COUNT(*) FROM youtube_transcript_master WHERE user_id IS NOT NULL) as transcripts_with_user_id,
  (SELECT COUNT(*) FROM youtube_org_videos WHERE pipeline_stage IS NOT NULL) as videos_with_pipeline_stage;

-- Show pipeline status distribution
SELECT 'PIPELINE STATUS' as report_type, * FROM get_pipeline_status();

-- Show any stuck videos
SELECT 'STUCK VIDEOS' as report_type, * FROM get_stuck_videos(2) LIMIT 5;