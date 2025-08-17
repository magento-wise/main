-- 🔧 FIX PENDING VIDEOS PROCESSING
-- This script will process the 63 pending videos in youtube_org_videos into article previews

-- 1. First, let's check what we have in the pending videos
SELECT 
  COUNT(*) as total_pending_videos,
  COUNT(CASE WHEN metadata IS NOT NULL THEN 1 END) as videos_with_metadata,
  COUNT(CASE WHEN metadata IS NULL THEN 1 END) as videos_without_metadata
FROM youtube_org_videos 
WHERE status = 'pending'
  AND created_at > NOW() - INTERVAL '7 days';

-- 2. Check a few videos to see their metadata structure
SELECT 
  id,
  video_id,
  status,
  metadata,
  created_at
FROM youtube_org_videos 
WHERE status = 'pending'
  AND metadata IS NOT NULL
ORDER BY created_at DESC
LIMIT 3;

-- 3. Create article previews from pending videos that have metadata
-- This will process videos that have been found but not yet converted to previews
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
LIMIT 20; -- Process 20 videos at a time to avoid overwhelming the system

-- 4. Update the processed videos status
UPDATE youtube_org_videos 
SET 
  status = 'processed',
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

-- 5. Check the results
SELECT 
  COUNT(*) as total_previews,
  COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_previews,
  COUNT(CASE WHEN status = 'approved' THEN 1 END) as approved_previews,
  COUNT(CASE WHEN status = 'rejected' THEN 1 END) as rejected_previews,
  MIN(created_at) as oldest_preview,
  MAX(created_at) as newest_preview
FROM article_previews;

-- 6. Check remaining pending videos
SELECT 
  COUNT(*) as remaining_pending_videos,
  COUNT(CASE WHEN metadata IS NOT NULL THEN 1 END) as videos_with_metadata,
  COUNT(CASE WHEN metadata IS NULL THEN 1 END) as videos_without_metadata
FROM youtube_org_videos 
WHERE status = 'pending'
  AND created_at > NOW() - INTERVAL '7 days';
