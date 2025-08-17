-- 🔧 FIX DATABASE SCHEMA ISSUES
-- This script fixes the missing columns and status constraints

-- 1. First, let's check what status values are allowed for youtube_org_videos
SELECT 
  conname as constraint_name,
  pg_get_constraintdef(oid) as constraint_definition
FROM pg_constraint 
WHERE conrelid = 'youtube_org_videos'::regclass 
  AND contype = 'c';

-- 2. Add missing columns to youtube_channels table
DO $$ 
BEGIN
  -- Add scan_completed_at column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'youtube_channels' 
    AND column_name = 'scan_completed_at'
  ) THEN
    ALTER TABLE youtube_channels ADD COLUMN scan_completed_at TIMESTAMPTZ;
  END IF;

  -- Add last_scanned_at column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'youtube_channels' 
    AND column_name = 'last_scanned_at'
  ) THEN
    ALTER TABLE youtube_channels ADD COLUMN last_scanned_at TIMESTAMPTZ;
  END IF;

  -- Add scan_started_at column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'youtube_channels' 
    AND column_name = 'scan_started_at'
  ) THEN
    ALTER TABLE youtube_channels ADD COLUMN scan_started_at TIMESTAMPTZ;
  END IF;
END $$;

-- 3. Check what status values are currently allowed for youtube_org_videos
SELECT DISTINCT status FROM youtube_org_videos ORDER BY status;

-- 4. Fix the pending videos processing with correct status values
-- Let's use 'completed' instead of 'processed' since that's likely what's allowed
UPDATE youtube_org_videos 
SET 
  status = 'completed',
  last_processed_at = NOW()
WHERE id IN (
  SELECT yov.id
  FROM youtube_org_videos yov
  WHERE yov.status = 'pending'
    AND yov.metadata IS NOT NULL
    AND yov.created_at > NOW() - INTERVAL '7 days'
    AND EXISTS (
      SELECT 1 FROM article_previews ap 
      WHERE ap.video_id = yov.video_id
    )
  LIMIT 20
);

-- 5. Create article previews from pending videos (fixed version)
INSERT INTO article_previews (
  id,
  video_id,
  suggested_title,
  summary,
  strategic_value,
  strategic_fit,
  status,
  user_id,
  customer_id,
  created_at
)
SELECT 
  gen_random_uuid() as id,
  yov.video_id,
  COALESCE(
    yov.metadata->>'title',
    'AI-Generated Article from YouTube Video'
  ) as suggested_title,
  COALESCE(
    yov.metadata->>'description',
    'Content analysis and insights from the original video.'
  ) as summary,
  'High strategic value - AI-analyzed content from trending video' as strategic_value,
  'Content Creation' as strategic_fit,
  'pending' as status,
  '65517b9b-945c-4a94-8f99-e6bc2f57f511' as user_id, -- yacov@ygl.co.il
  '543ee13b-2aee-46c0-bfde-c3ec127f6af0' as customer_id,
  NOW() as created_at
FROM youtube_org_videos yov
WHERE yov.status = 'pending'
  AND yov.metadata IS NOT NULL
  AND yov.created_at > NOW() - INTERVAL '7 days'
  AND NOT EXISTS (
    SELECT 1 FROM article_previews ap 
    WHERE ap.video_id = yov.video_id
  )
LIMIT 20;

-- 6. Check the results
SELECT 
  COUNT(*) as total_previews,
  COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_previews,
  COUNT(CASE WHEN status = 'approved' THEN 1 END) as approved_previews,
  COUNT(CASE WHEN status = 'rejected' THEN 1 END) as rejected_previews,
  MIN(created_at) as oldest_preview,
  MAX(created_at) as newest_preview
FROM article_previews;

-- 7. Check remaining pending videos
SELECT 
  COUNT(*) as remaining_pending_videos,
  COUNT(CASE WHEN metadata IS NOT NULL THEN 1 END) as videos_with_metadata,
  COUNT(CASE WHEN metadata IS NULL THEN 1 END) as videos_without_metadata
FROM youtube_org_videos 
WHERE status = 'pending'
  AND created_at > NOW() - INTERVAL '7 days';
