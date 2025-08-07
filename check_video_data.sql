-- AuthorityRank - Check Existing Video Data
-- This script checks what video data exists in our tables

-- =============================================================================
-- CHECK ARTICLE_PREVIEWS DATA
-- =============================================================================

SELECT 
    'ARTICLE_PREVIEWS_DATA' as table_name,
    COUNT(*) as total_previews,
    COUNT(video_id) as previews_with_video_id,
    COUNT(transcript) as previews_with_transcript,
    COUNT(summary) as previews_with_summary,
    COUNT(channel_name) as previews_with_channel,
    COUNT(video_title) as previews_with_video_title
FROM article_previews;

-- Show sample data from article_previews
SELECT 
    'SAMPLE_ARTICLE_PREVIEWS' as info,
    id,
    video_id,
    video_title,
    channel_name,
    CASE 
        WHEN LENGTH(transcript) > 0 THEN 'HAS_TRANSCRIPT'
        ELSE 'NO_TRANSCRIPT'
    END as transcript_status,
    LENGTH(transcript) as transcript_length,
    created_at
FROM article_previews 
WHERE video_id IS NOT NULL
ORDER BY created_at DESC
LIMIT 10;

-- =============================================================================
-- CHECK ARTICLES DATA
-- =============================================================================

SELECT 
    'ARTICLES_DATA' as table_name,
    COUNT(*) as total_articles,
    COUNT(video_id) as articles_with_video_id,
    COUNT(content) as articles_with_content,
    COUNT(excerpt) as articles_with_excerpt
FROM articles;

-- Show sample data from articles
SELECT 
    'SAMPLE_ARTICLES' as info,
    id,
    video_id,
    title,
    CASE 
        WHEN LENGTH(content) > 0 THEN 'HAS_CONTENT'
        ELSE 'NO_CONTENT'
    END as content_status,
    LENGTH(content) as content_length,
    created_at
FROM articles 
WHERE video_id IS NOT NULL
ORDER BY created_at DESC
LIMIT 10;

-- =============================================================================
-- CHECK VIDEOS TABLE STATUS
-- =============================================================================

SELECT 
    'VIDEOS_TABLE_STATUS' as info,
    COUNT(*) as total_videos,
    COUNT(transcript) as videos_with_transcript,
    COUNT(title) as videos_with_title,
    COUNT(channel_name) as videos_with_channel
FROM videos;

-- =============================================================================
-- CHECK FOR POTENTIAL MIGRATION DATA
-- =============================================================================

-- Check how many unique videos we have across all tables
SELECT 
    'UNIQUE_VIDEOS_ACROSS_TABLES' as info,
    COUNT(DISTINCT video_id) as unique_video_ids
FROM (
    SELECT video_id FROM article_previews WHERE video_id IS NOT NULL
    UNION
    SELECT video_id FROM articles WHERE video_id IS NOT NULL
) all_videos;

-- Show unique video IDs that could be migrated
SELECT 
    'UNIQUE_VIDEO_IDS_FOR_MIGRATION' as info,
    video_id,
    'Found in article_previews' as source
FROM (
    SELECT DISTINCT video_id 
    FROM article_previews 
    WHERE video_id IS NOT NULL
) ap_videos
ORDER BY video_id
LIMIT 20;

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
    (SELECT COUNT(*) FROM article_previews WHERE transcript IS NOT NULL AND transcript != '') as previews_with_transcript,
    (SELECT COUNT(*) FROM videos) as current_videos_count
FROM (SELECT 1) dummy;
