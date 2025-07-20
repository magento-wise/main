-- STEP 1: Fix the ambiguous column reference and restore original structure

-- First, ensure articles.video_id is properly set with qualified column names
UPDATE articles 
SET video_id = COALESCE(articles.video_id, ap.video_id)
FROM article_previews ap 
WHERE articles.preview_id = ap.id 
AND articles.video_id IS NULL;

-- Drop unnecessary new columns that were added in recent migrations
ALTER TABLE articles DROP COLUMN IF EXISTS video_uuid;

-- Remove new tables that your published site doesn't use
DROP TABLE IF EXISTS videos CASCADE;
DROP TABLE IF EXISTS service_usage CASCADE;