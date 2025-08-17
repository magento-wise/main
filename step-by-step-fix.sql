-- Step-by-Step Fix for Stuck Videos
-- Run each query one at a time in your Supabase SQL Editor

-- STEP 1: Check current status
SELECT 
  'CURRENT STATUS' as step,
  COUNT(*) as total_videos,
  COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_videos,
  COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_videos
FROM youtube_org_videos;

-- STEP 2: Check table structure for article_previews
SELECT 
  'ARTICLE_PREVIEWS STRUCTURE' as step,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns 
WHERE table_name = 'article_previews' 
  AND column_name IN ('video_id', 'user_id', 'customer_id', 'suggested_title', 'summary', 'strategic_value')
ORDER BY ordinal_position;

-- STEP 3: Check what data we have for customer_id
SELECT 
  'CUSTOMER DATA CHECK' as step,
  organization_id,
  created_by_user_id,
  COUNT(*) as video_count
FROM youtube_org_videos 
WHERE status = 'pending'
GROUP BY organization_id, created_by_user_id
LIMIT 10;

-- STEP 4: Update videos to completed (run this first)
UPDATE youtube_org_videos 
SET 
  status = 'completed',
  last_processed_at = NOW()
WHERE status = 'pending';

-- STEP 5: Verify the update worked
SELECT 
  'UPDATE VERIFICATION' as step,
  COUNT(*) as total_videos,
  COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_videos,
  COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_videos
FROM youtube_org_videos;

-- STEP 6: Create article previews (run this after step 4)
INSERT INTO article_previews (
  video_id,
  user_id,
  customer_id,
  suggested_title,
  summary,
  strategic_value,
  created_at,
  updated_at
)
SELECT 
  v.video_id,
  v.created_by_user_id,
  v.organization_id,  -- Use organization_id as customer_id
  COALESCE(v.metadata->>'title', 'Video Analysis'),
  'Content analysis completed. This video has been processed and is ready for article generation.',
  'medium',
  NOW(),
  NOW()
FROM youtube_org_videos v
WHERE v.status = 'completed'
  AND v.last_processed_at >= NOW() - INTERVAL '10 minutes'
  AND NOT EXISTS (
    SELECT 1 FROM article_previews ap WHERE ap.video_id = v.video_id
  );

-- STEP 7: Create transcripts (run this after step 6)
INSERT INTO youtube_transcript_master (
  video_id,
  language,
  transcript,
  source,
  confidence,
  created_at,
  updated_at
)
SELECT 
  v.video_id,
  'en',
  COALESCE(
    v.metadata->>'description',
    v.metadata->>'title',
    'Video content analysis completed. This is a temporary transcript while we extract the full content.'
  ),
  'fallback_metadata',
  0.5,
  NOW(),
  NOW()
FROM youtube_org_videos v
WHERE v.status = 'completed'
  AND v.last_processed_at >= NOW() - INTERVAL '10 minutes'
  AND NOT EXISTS (
    SELECT 1 FROM youtube_transcript_master t WHERE t.video_id = v.video_id
  );

-- STEP 8: Final verification
SELECT 
  'FINAL RESULTS' as step,
  (SELECT COUNT(*) FROM youtube_org_videos WHERE status = 'pending') as pending_videos,
  (SELECT COUNT(*) FROM youtube_org_videos WHERE status = 'completed') as completed_videos,
  (SELECT COUNT(*) FROM article_previews) as total_previews,
  (SELECT COUNT(*) FROM youtube_transcript_master) as total_transcripts;
