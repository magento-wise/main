-- AuthorityRank - Simple Data Check
-- This script checks what data exists without assuming column names

-- =============================================================================
-- CHECK WHAT COLUMNS EXIST IN ARTICLE_PREVIEWS
-- =============================================================================

SELECT 
    'ARTICLE_PREVIEWS_COLUMNS' as info,
    column_name,
    data_type
FROM information_schema.columns 
WHERE table_name = 'article_previews'
ORDER BY ordinal_position;

-- =============================================================================
-- CHECK WHAT COLUMNS EXIST IN ARTICLES
-- =============================================================================

SELECT 
    'ARTICLES_COLUMNS' as info,
    column_name,
    data_type
FROM information_schema.columns 
WHERE table_name = 'articles'
ORDER BY ordinal_position;

-- =============================================================================
-- CHECK WHAT COLUMNS EXIST IN VIDEOS
-- =============================================================================

SELECT 
    'VIDEOS_COLUMNS' as info,
    column_name,
    data_type
FROM information_schema.columns 
WHERE table_name = 'videos'
ORDER BY ordinal_position;

-- =============================================================================
-- BASIC COUNT OF RECORDS
-- =============================================================================

SELECT 
    'BASIC_COUNTS' as info,
    (SELECT COUNT(*) FROM article_previews) as total_previews,
    (SELECT COUNT(*) FROM articles) as total_articles,
    (SELECT COUNT(*) FROM videos) as total_videos;

-- =============================================================================
-- CHECK FOR VIDEO_ID COLUMN (if it exists)
-- =============================================================================

DO $$
BEGIN
    -- Check if video_id column exists in article_previews
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'article_previews' AND column_name = 'video_id') THEN
        RAISE NOTICE 'video_id column exists in article_previews';
        
        -- Show count of records with video_id
        PERFORM (SELECT COUNT(*) FROM article_previews WHERE video_id IS NOT NULL);
        RAISE NOTICE 'Records with video_id: %', (SELECT COUNT(*) FROM article_previews WHERE video_id IS NOT NULL);
        
    ELSE
        RAISE NOTICE 'video_id column does NOT exist in article_previews';
    END IF;
    
    -- Check if video_id column exists in articles
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'articles' AND column_name = 'video_id') THEN
        RAISE NOTICE 'video_id column exists in articles';
        
        -- Show count of records with video_id
        PERFORM (SELECT COUNT(*) FROM articles WHERE video_id IS NOT NULL);
        RAISE NOTICE 'Records with video_id: %', (SELECT COUNT(*) FROM articles WHERE video_id IS NOT NULL);
        
    ELSE
        RAISE NOTICE 'video_id column does NOT exist in articles';
    END IF;
END $$;

-- =============================================================================
-- SHOW SAMPLE DATA (if video_id exists)
-- =============================================================================

-- Show sample from article_previews if video_id exists
DO $$
DECLARE
    r RECORD;
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'article_previews' AND column_name = 'video_id') THEN
        
        RAISE NOTICE 'Sample article_previews with video_id:';
        FOR r IN SELECT id, video_id, created_at FROM article_previews 
                 WHERE video_id IS NOT NULL ORDER BY created_at DESC LIMIT 5 LOOP
            RAISE NOTICE 'ID: %, Video ID: %, Created: %', r.id, r.video_id, r.created_at;
        END LOOP;
        
    END IF;
END $$;
