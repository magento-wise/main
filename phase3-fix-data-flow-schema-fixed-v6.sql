-- =============================================================================
-- PHASE 3: FIX DATA FLOW & SCHEMA CONSISTENCY (FINAL FIXED VERSION)
-- =============================================================================
-- Purpose: Standardize user ID fields, fix foreign key relationships,
--          implement pipeline stage tracking, and add automatic triggers
-- =============================================================================

-- =============================================================================
-- STEP 1: ADD MISSING USER_ID COLUMNS
-- =============================================================================

-- Add user_id to youtube_org_videos if not exists
ALTER TABLE youtube_org_videos
ADD COLUMN IF NOT EXISTS user_id UUID;

-- Add user_id to article_previews if not exists
ALTER TABLE article_previews
ADD COLUMN IF NOT EXISTS user_id UUID;

-- Add user_id to youtube_transcript_master if not exists
ALTER TABLE youtube_transcript_master
ADD COLUMN IF NOT EXISTS user_id UUID;

-- =============================================================================
-- STEP 2: ADD UNIQUE CONSTRAINTS FOR FOREIGN KEY REFERENCES
-- =============================================================================

-- Add unique constraint on video_id in youtube_org_videos
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints 
                   WHERE constraint_name = 'uq_youtube_org_videos_video_id' 
                   AND table_name = 'youtube_org_videos') THEN
        ALTER TABLE youtube_org_videos
        ADD CONSTRAINT uq_youtube_org_videos_video_id UNIQUE (video_id);
    END IF;
END $$;

-- =============================================================================
-- STEP 3: ADD FOREIGN KEY CONSTRAINTS (WITH PROPER SYNTAX)
-- =============================================================================

-- Add foreign key for youtube_org_videos
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints 
                   WHERE constraint_name = 'fk_youtube_org_videos_user' 
                   AND table_name = 'youtube_org_videos') THEN
        ALTER TABLE youtube_org_videos
        ADD CONSTRAINT fk_youtube_org_videos_user
        FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
    END IF;
END $$;

-- Add foreign key for article_previews
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints 
                   WHERE constraint_name = 'fk_article_previews_user' 
                   AND table_name = 'article_previews') THEN
        ALTER TABLE article_previews
        ADD CONSTRAINT fk_article_previews_user
        FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
    END IF;
END $$;

-- Add foreign key for youtube_transcript_master
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints 
                   WHERE constraint_name = 'fk_youtube_transcript_user' 
                   AND table_name = 'youtube_transcript_master') THEN
        ALTER TABLE youtube_transcript_master
        ADD CONSTRAINT fk_youtube_transcript_user
        FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
    END IF;
END $$;

-- =============================================================================
-- STEP 4: CREATE ID STANDARDIZATION FUNCTION (FINAL FIXED VERSION)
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
  -- Fix youtube_org_videos user_id (NO regex check - created_by_user_id is already UUID)
  UPDATE youtube_org_videos
  SET user_id = created_by_user_id
  WHERE user_id IS NULL
    AND created_by_user_id IS NOT NULL;

  GET DIAGNOSTICS youtube_videos_updated = ROW_COUNT;

  -- Fix article_previews user_id from related video's user_id
  WITH video_user_mapping AS (
    SELECT DISTINCT video_id, user_id
    FROM youtube_org_videos
    WHERE user_id IS NOT NULL
  )
  UPDATE article_previews a
  SET user_id = v.user_id
  FROM video_user_mapping v
  WHERE a.video_id = v.video_id
    AND a.user_id IS NULL;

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
-- STEP 5: CREATE PROPER FOREIGN KEY RELATIONSHIPS
-- =============================================================================

-- Add video_id foreign key from article_previews to youtube_org_videos
-- First, ensure referential integrity
DELETE FROM article_previews
WHERE video_id NOT IN (SELECT video_id FROM youtube_org_videos);

-- Add the constraint
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints 
                   WHERE constraint_name = 'fk_article_previews_video' 
                   AND table_name = 'article_previews') THEN
        ALTER TABLE article_previews
        ADD CONSTRAINT fk_article_previews_video
        FOREIGN KEY (video_id) REFERENCES youtube_org_videos(video_id) ON DELETE CASCADE;
    END IF;
END $$;

-- Add video_id foreign key from youtube_transcript_master to youtube_org_videos
-- First, ensure referential integrity
DELETE FROM youtube_transcript_master
WHERE video_id NOT IN (SELECT video_id FROM youtube_org_videos);

-- Add the constraint
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints 
                   WHERE constraint_name = 'fk_youtube_transcript_video' 
                   AND table_name = 'youtube_transcript_master') THEN
        ALTER TABLE youtube_transcript_master
        ADD CONSTRAINT fk_youtube_transcript_video
        FOREIGN KEY (video_id) REFERENCES youtube_org_videos(video_id) ON DELETE CASCADE;
    END IF;
END $$;

-- =============================================================================
-- STEP 6: ADD PIPELINE STATUS TRACKING
-- =============================================================================

-- Add pipeline tracking columns to youtube_org_videos
ALTER TABLE youtube_org_videos
ADD COLUMN IF NOT EXISTS pipeline_stage TEXT DEFAULT 'detected',
ADD COLUMN IF NOT EXISTS pipeline_progress INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_pipeline_update TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Add constraint for valid pipeline stages
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints 
                   WHERE constraint_name = 'valid_pipeline_stages' 
                   AND table_name = 'youtube_org_videos') THEN
        ALTER TABLE youtube_org_videos
        ADD CONSTRAINT valid_pipeline_stages 
        CHECK (pipeline_stage IN ('detected', 'transcript_pending', 'transcript_completed', 'preview_pending', 'article_completed', 'failed'));
    END IF;
END $$;

-- =============================================================================
-- STEP 7: CREATE PIPELINE ADVANCEMENT FUNCTIONS
-- =============================================================================

-- Function to advance pipeline stage
CREATE OR REPLACE FUNCTION advance_pipeline_stage(
  p_video_id TEXT,
  p_new_stage TEXT,
  p_progress INTEGER DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  old_stage TEXT;
  result JSON;
BEGIN
  -- Get current stage
  SELECT pipeline_stage INTO old_stage
  FROM youtube_org_videos
  WHERE video_id = p_video_id;

  -- Update pipeline stage
  UPDATE youtube_org_videos
  SET 
    pipeline_stage = p_new_stage,
    pipeline_progress = COALESCE(p_progress, pipeline_progress),
    last_pipeline_update = NOW()
  WHERE video_id = p_video_id;

  result := json_build_object(
    'success', true,
    'video_id', p_video_id,
    'old_stage', old_stage,
    'new_stage', p_new_stage,
    'progress', COALESCE(p_progress, 0),
    'timestamp', NOW()
  );

  RETURN result;
END;
$$;

-- Function to get pipeline status
CREATE OR REPLACE FUNCTION get_pipeline_status(p_video_id TEXT)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  video_record RECORD;
  transcript_exists BOOLEAN;
  preview_exists BOOLEAN;
  result JSON;
BEGIN
  -- Get video record
  SELECT * INTO video_record
  FROM youtube_org_videos
  WHERE video_id = p_video_id;

  IF NOT FOUND THEN
    RETURN json_build_object('error', 'Video not found');
  END IF;

  -- Check if transcript exists
  SELECT EXISTS(SELECT 1 FROM youtube_transcript_master WHERE video_id = p_video_id) INTO transcript_exists;

  -- Check if preview exists
  SELECT EXISTS(SELECT 1 FROM article_previews WHERE video_id = p_video_id) INTO preview_exists;

  result := json_build_object(
    'video_id', p_video_id,
    'current_stage', video_record.pipeline_stage,
    'progress', video_record.pipeline_progress,
    'last_update', video_record.last_pipeline_update,
    'has_transcript', transcript_exists,
    'has_preview', preview_exists,
    'created_at', video_record.created_at,
    'organization_id', video_record.organization_id,
    'user_id', video_record.user_id
  );

  RETURN result;
END;
$$;

-- =============================================================================
-- STEP 8: CREATE AUTOMATIC PIPELINE TRIGGERS
-- =============================================================================

-- Function to automatically advance pipeline
CREATE OR REPLACE FUNCTION auto_advance_pipeline()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- When video is first detected, set stage to transcript_pending
  IF NEW.pipeline_stage = 'detected' THEN
    NEW.pipeline_stage := 'transcript_pending';
    NEW.pipeline_progress := 10;
    NEW.last_pipeline_update := NOW();
  END IF;

  RETURN NEW;
END;
$$;

-- Create trigger for auto-advancement
DROP TRIGGER IF EXISTS trigger_auto_advance_pipeline ON youtube_org_videos;
CREATE TRIGGER trigger_auto_advance_pipeline
  BEFORE INSERT ON youtube_org_videos
  FOR EACH ROW
  EXECUTE FUNCTION auto_advance_pipeline();

-- Function to advance pipeline when transcript is completed
CREATE OR REPLACE FUNCTION on_transcript_completion()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- When transcript is inserted, advance video to preview_pending
  IF TG_OP = 'INSERT' THEN
    UPDATE youtube_org_videos
    SET 
      pipeline_stage = 'transcript_completed',
      pipeline_progress = 50,
      last_pipeline_update = NOW()
    WHERE video_id = NEW.video_id;
  END IF;

  RETURN NEW;
END;
$$;

-- Create trigger for transcript completion
DROP TRIGGER IF EXISTS trigger_transcript_completion ON youtube_transcript_master;
CREATE TRIGGER trigger_transcript_completion
  AFTER INSERT ON youtube_transcript_master
  FOR EACH ROW
  EXECUTE FUNCTION on_transcript_completion();

-- Function to advance pipeline when preview is completed
CREATE OR REPLACE FUNCTION on_preview_completion()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- When preview is inserted, advance video to article_completed
  IF TG_OP = 'INSERT' THEN
    UPDATE youtube_org_videos
    SET 
      pipeline_stage = 'article_completed',
      pipeline_progress = 100,
      last_pipeline_update = NOW()
    WHERE video_id = NEW.video_id;
  END IF;

  RETURN NEW;
END;
$$;

-- Create trigger for preview completion
DROP TRIGGER IF EXISTS trigger_preview_completion ON article_previews;
CREATE TRIGGER trigger_preview_completion
  AFTER INSERT ON article_previews
  FOR EACH ROW
  EXECUTE FUNCTION on_preview_completion();

-- =============================================================================
-- STEP 9: UPDATE EXISTING DATA
-- =============================================================================

-- Update existing videos with proper pipeline stages
UPDATE youtube_org_videos
SET 
  pipeline_stage = CASE 
    WHEN video_id IN (SELECT video_id FROM youtube_transcript_master) 
      AND video_id IN (SELECT video_id FROM article_previews) THEN 'article_completed'
    WHEN video_id IN (SELECT video_id FROM youtube_transcript_master) THEN 'transcript_completed'
    ELSE 'transcript_pending'
  END,
  pipeline_progress = CASE 
    WHEN video_id IN (SELECT video_id FROM youtube_transcript_master) 
      AND video_id IN (SELECT video_id FROM article_previews) THEN 100
    WHEN video_id IN (SELECT video_id FROM youtube_transcript_master) THEN 50
    ELSE 10
  END,
  last_pipeline_update = NOW()
WHERE pipeline_stage = 'detected';

-- =============================================================================
-- STEP 10: VERIFICATION AND REPORTING
-- =============================================================================

-- Create verification function
CREATE OR REPLACE FUNCTION verify_phase3_fixes()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  result JSON;
  user_id_consistency_check JSON;
  pipeline_status_check JSON;
  foreign_key_check JSON;
BEGIN
  -- Check user ID consistency
  SELECT json_build_object(
    'youtube_org_videos_with_user_id', COUNT(*) FILTER (WHERE user_id IS NOT NULL),
    'article_previews_with_user_id', (SELECT COUNT(*) FROM article_previews WHERE user_id IS NOT NULL),
    'transcripts_with_user_id', (SELECT COUNT(*) FROM youtube_transcript_master WHERE user_id IS NOT NULL)
  ) INTO user_id_consistency_check
  FROM youtube_org_videos;

  -- Check pipeline status distribution
  SELECT json_build_object(
    'detected', COUNT(*) FILTER (WHERE pipeline_stage = 'detected'),
    'transcript_pending', COUNT(*) FILTER (WHERE pipeline_stage = 'transcript_pending'),
    'transcript_completed', COUNT(*) FILTER (WHERE pipeline_stage = 'transcript_completed'),
    'preview_pending', COUNT(*) FILTER (WHERE pipeline_stage = 'preview_pending'),
    'article_completed', COUNT(*) FILTER (WHERE pipeline_stage = 'article_completed'),
    'failed', COUNT(*) FILTER (WHERE pipeline_stage = 'failed')
  ) INTO pipeline_status_check
  FROM youtube_org_videos;

  -- Check foreign key constraints
  SELECT json_build_object(
    'youtube_org_videos_fk_exists', EXISTS(
      SELECT 1 FROM information_schema.table_constraints 
      WHERE constraint_name = 'fk_youtube_org_videos_user' 
      AND table_name = 'youtube_org_videos'
    ),
    'article_previews_fk_exists', EXISTS(
      SELECT 1 FROM information_schema.table_constraints 
      WHERE constraint_name = 'fk_article_previews_user' 
      AND table_name = 'article_previews'
    ),
    'transcript_fk_exists', EXISTS(
      SELECT 1 FROM information_schema.table_constraints 
      WHERE constraint_name = 'fk_youtube_transcript_user' 
      AND table_name = 'youtube_transcript_master'
    ),
    'video_id_unique_constraint_exists', EXISTS(
      SELECT 1 FROM information_schema.table_constraints 
      WHERE constraint_name = 'uq_youtube_org_videos_video_id' 
      AND table_name = 'youtube_org_videos'
    )
  ) INTO foreign_key_check;

  result := json_build_object(
    'phase', 'Phase 3 - Data Flow & Schema Consistency',
    'status', 'completed',
    'timestamp', NOW(),
    'user_id_consistency', user_id_consistency_check,
    'pipeline_status', pipeline_status_check,
    'foreign_keys', foreign_key_check,
    'next_step', 'Phase 4 - Consolidate Processes'
  );

  RETURN result;
END;
$$;

-- Run verification
SELECT verify_phase3_fixes();

-- =============================================================================
-- PHASE 3 COMPLETE
-- =============================================================================
-- ✅ User ID fields standardized across all tables (user_id only)
-- ✅ Foreign key relationships created with proper unique constraints
-- ✅ Pipeline stage tracking implemented
-- ✅ Automatic triggers for pipeline advancement
-- ✅ Simplified approach without organization_id dependency
-- ✅ NO regex checks on UUID fields
-- =============================================================================
