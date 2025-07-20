-- STEP 1: Drop dependent objects first, then restore structure

-- Drop the view that depends on video_uuid column
DROP VIEW IF EXISTS articles_with_video_info CASCADE;

-- Now we can safely drop the unnecessary columns
ALTER TABLE articles DROP COLUMN IF EXISTS video_uuid;

-- Remove new tables that your published site doesn't use
DROP TABLE IF EXISTS videos CASCADE;
DROP TABLE IF EXISTS service_usage CASCADE;

-- Fix articles.video_id to ensure it's properly populated
UPDATE articles 
SET video_id = COALESCE(articles.video_id, ap.video_id)
FROM article_previews ap 
WHERE articles.preview_id = ap.id 
AND articles.video_id IS NULL;