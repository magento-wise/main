-- Check what data should be showing on /pipe page for your user
-- User ID: 65517b9b-945c-4a94-8f99-e6bc2f57f511

-- 1. Check article_previews (should show in "Pending" tab)
SELECT 
  COUNT(*) as total_previews,
  COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_previews,
  COUNT(CASE WHEN status = 'approved' THEN 1 END) as approved_previews,
  COUNT(CASE WHEN status = 'rejected' THEN 1 END) as rejected_previews
FROM article_previews 
WHERE user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511';

-- 2. Check articles (should show in "Ready", "Scheduled", "Published" tabs)
SELECT 
  COUNT(*) as total_articles,
  COUNT(CASE WHEN workflow_stage = 'awaiting_final_approval' THEN 1 END) as ready_articles,
  COUNT(CASE WHEN workflow_stage = 'scheduled' THEN 1 END) as scheduled_articles,
  COUNT(CASE WHEN workflow_stage = 'published' THEN 1 END) as published_articles,
  COUNT(CASE WHEN workflow_stage IN ('queued_for_generation', 'generating_article', 'generating_banner') THEN 1 END) as processing_articles
FROM articles 
WHERE user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511';

-- 3. Sample data from article_previews
SELECT 
  id,
  video_id,
  suggested_title,
  status,
  created_at
FROM article_previews 
WHERE user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511'
ORDER BY created_at DESC
LIMIT 5;

-- 4. Sample data from articles
SELECT 
  id,
  title,
  workflow_stage,
  status,
  created_at
FROM articles 
WHERE user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511'
ORDER BY created_at DESC
LIMIT 5;

-- 5. Check if videos were processed
SELECT 
  COUNT(*) as total_videos,
  COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_videos,
  COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_videos,
  COUNT(CASE WHEN status = 'error' THEN 1 END) as error_videos
FROM youtube_org_videos 
WHERE created_by_user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511';
