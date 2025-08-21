-- AuthorityRank - Ultra Simple Data Check
-- This script checks what data exists without any complex syntax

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
-- CHECK IF VIDEO_ID COLUMN EXISTS AND HAS DATA
-- =============================================================================

-- Check if video_id exists in article_previews
SELECT 
    'VIDEO_ID_CHECK_ARTICLE_PREVIEWS' as info,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.columns 
                    WHERE table_name = 'article_previews' AND column_name = 'video_id') 
        THEN 'EXISTS'
        ELSE 'DOES_NOT_EXIST'
    END as video_id_column_status,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.columns 
                    WHERE table_name = 'article_previews' AND column_name = 'video_id') 
        THEN (SELECT COUNT(*) FROM article_previews WHERE video_id IS NOT NULL)
        ELSE 0
    END as records_with_video_id;

-- Check if video_id exists in articles
SELECT 
    'VIDEO_ID_CHECK_ARTICLES' as info,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.columns 
                    WHERE table_name = 'articles' AND column_name = 'video_id') 
        THEN 'EXISTS'
        ELSE 'DOES_NOT_EXIST'
    END as video_id_column_status,
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.columns 
                    WHERE table_name = 'articles' AND column_name = 'video_id') 
        THEN (SELECT COUNT(*) FROM articles WHERE video_id IS NOT NULL)
        ELSE 0
    END as records_with_video_id;

-- =============================================================================
-- SHOW SAMPLE DATA (if video_id exists)
-- =============================================================================

-- Show sample from article_previews if video_id exists
SELECT 
    'SAMPLE_ARTICLE_PREVIEWS' as info,
    id,
    video_id,
    created_at
FROM article_previews 
WHERE video_id IS NOT NULL 
ORDER BY created_at DESC 
LIMIT 5;

-- Show sample from articles if video_id exists
SELECT 
    'SAMPLE_ARTICLES' as info,
    id,
    video_id,
    title,
    created_at
FROM articles 
WHERE video_id IS NOT NULL 
ORDER BY created_at DESC 
LIMIT 5;

-- =============================================================================
-- SUMMARY
-- =============================================================================

SELECT 
    'MIGRATION_READINESS' as status,
    CASE 
        WHEN (SELECT COUNT(*) FROM article_previews WHERE video_id IS NOT NULL) > 0 
        THEN 'READY_TO_MIGRATE'
        ELSE 'NO_DATA_TO_MIGRATE'
    END as migration_status,
    (SELECT COUNT(*) FROM article_previews WHERE video_id IS NOT NULL) as previews_with_video_id,
    (SELECT COUNT(*) FROM articles WHERE video_id IS NOT NULL) as articles_with_video_id,
    (SELECT COUNT(*) FROM videos) as current_videos_count;
