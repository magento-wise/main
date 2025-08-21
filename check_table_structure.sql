-- AuthorityRank - Check Table Structure
-- This script checks the actual columns in our tables

-- =============================================================================
-- CHECK ARTICLE_PREVIEWS TABLE STRUCTURE
-- =============================================================================

SELECT 
    'ARTICLE_PREVIEWS_COLUMNS' as info,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'article_previews'
ORDER BY ordinal_position;

-- =============================================================================
-- CHECK ARTICLES TABLE STRUCTURE
-- =============================================================================

SELECT 
    'ARTICLES_COLUMNS' as info,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'articles'
ORDER BY ordinal_position;

-- =============================================================================
-- CHECK VIDEOS TABLE STRUCTURE
-- =============================================================================

SELECT 
    'VIDEOS_COLUMNS' as info,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'videos'
ORDER BY ordinal_position;

-- =============================================================================
-- SIMPLE DATA CHECK
-- =============================================================================

-- Check article_previews data (using only existing columns)
SELECT 
    'ARTICLE_PREVIEWS_DATA' as table_name,
    COUNT(*) as total_previews,
    COUNT(video_id) as previews_with_video_id,
    COUNT(transcript) as previews_with_transcript,
    COUNT(summary) as previews_with_summary,
    COUNT(channel_name) as previews_with_channel,
    COUNT(video_title) as previews_with_video_title
FROM article_previews;

-- Show sample data from article_previews (using only existing columns)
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
