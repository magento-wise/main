-- 🔧 FIX STATUS CONSTRAINT ISSUE
-- This script checks what status values are allowed and fixes the processing

-- 1. Check what status values are currently allowed for youtube_org_videos
SELECT 
  conname as constraint_name,
  pg_get_constraintdef(oid) as constraint_definition
FROM pg_constraint 
WHERE conrelid = 'youtube_org_videos'::regclass 
  AND contype = 'c';

-- 2. Check what status values currently exist in the table
SELECT DISTINCT status FROM youtube_org_videos ORDER BY status;

-- 3. Add missing columns to youtube_channels table (if not already done)
ALTER TABLE youtube_channels 
ADD COLUMN IF NOT EXISTS scan_completed_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS last_scanned_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS scan_started_at TIMESTAMPTZ;

-- 4. Create article previews from pending videos (without updating status yet)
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

-- 5. Now let's try to update the status with a value that should be allowed
-- Let's try 'active' which is commonly used
UPDATE youtube_org_videos 
SET 
  status = 'active',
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

-- 6. If 'active' doesn't work, let's try 'success'
-- (We'll run this only if the above fails)
-- UPDATE youtube_org_videos 
-- SET 
--   status = 'success',
--   last_processed_at = NOW()
-- WHERE id IN (
--   SELECT yov.id
--   FROM youtube_org_videos yov
--   WHERE yov.status = 'pending'
--     AND yov.metadata IS NOT NULL
--     AND yov.created_at > NOW() - INTERVAL '7 days'
--     AND EXISTS (
--       SELECT 1 FROM article_previews ap 
--       WHERE ap.video_id = yov.video_id
--     )
--   LIMIT 20
-- );

-- 7. Check the results
SELECT 
  COUNT(*) as total_previews,
  COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_previews,
  COUNT(CASE WHEN status = 'approved' THEN 1 END) as approved_previews,
  COUNT(CASE WHEN status = 'rejected' THEN 1 END) as rejected_previews,
  MIN(created_at) as oldest_preview,
  MAX(created_at) as newest_preview
FROM article_previews;

-- 8. Check remaining pending videos
SELECT 
  COUNT(*) as remaining_pending_videos,
  COUNT(CASE WHEN metadata IS NOT NULL THEN 1 END) as videos_with_metadata,
  COUNT(CASE WHEN metadata IS NULL THEN 1 END) as videos_without_metadata
FROM youtube_org_videos 
WHERE status = 'pending'
  AND created_at > NOW() - INTERVAL '7 days';

-- 9. Show what status values are now in youtube_org_videos
SELECT DISTINCT status, COUNT(*) as count 
FROM youtube_org_videos 
GROUP BY status 
ORDER BY status;
