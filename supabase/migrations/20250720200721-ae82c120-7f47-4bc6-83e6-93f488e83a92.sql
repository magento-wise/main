-- STEP 1: Restore original articles table structure for your published site
-- This focuses on making sure your published site works correctly

-- First, ensure articles.video_id is properly set (it should be there but let's make sure)
UPDATE articles 
SET video_id = COALESCE(video_id, ap.video_id)
FROM article_previews ap 
WHERE articles.preview_id = ap.id 
AND articles.video_id IS NULL;

-- Drop unnecessary new columns that were added in recent migrations
-- These aren't used by your published application
ALTER TABLE articles DROP COLUMN IF EXISTS video_uuid;

-- Remove new tables that your published site doesn't use
DROP TABLE IF EXISTS videos CASCADE;
DROP TABLE IF EXISTS service_usage CASCADE;

-- Check if youtube_api_keys has incorrect structure and fix it
-- Your app expects this to work with the customer relationship
DO $$
BEGIN
    -- Check if user_id column exists (it shouldn't for your live site)
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'youtube_api_keys' 
               AND column_name = 'user_id' 
               AND table_schema = 'public') THEN
        
        -- Remove the problematic user_id column and constraint
        ALTER TABLE youtube_api_keys DROP CONSTRAINT IF EXISTS unique_user_active_youtube_key;
        ALTER TABLE youtube_api_keys DROP COLUMN IF EXISTS user_id;
        
        -- Add back customer_id if it's missing
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                       WHERE table_name = 'youtube_api_keys' 
                       AND column_name = 'customer_id' 
                       AND table_schema = 'public') THEN
            ALTER TABLE youtube_api_keys ADD COLUMN customer_id UUID REFERENCES customers(id);
        END IF;
    END IF;
END
$$;

-- Remove user_wp_credentials table if it exists (your app doesn't use this)
DROP TABLE IF EXISTS user_wp_credentials CASCADE;

-- Ensure the articles_with_video_info view exists and works correctly
-- This is critical for your published application
DROP VIEW IF EXISTS articles_with_video_info;

CREATE VIEW articles_with_video_info AS
SELECT 
    a.*,
    ap.strategic_fit,
    ap.strategic_value,
    ap.summary as preview_summary,
    v.title as video_title,
    v.url as video_url
FROM articles a
LEFT JOIN article_previews ap ON a.preview_id = ap.id
LEFT JOIN (
    -- Simulate video info from article_previews since videos table should be removed
    SELECT 
        video_id,
        suggested_title as title,
        CASE 
            WHEN video_id LIKE '%youtube%' THEN 'https://www.youtube.com/watch?v=' || video_id
            ELSE NULL
        END as url
    FROM article_previews
    GROUP BY video_id, suggested_title
) v ON a.video_id = v.video_id;