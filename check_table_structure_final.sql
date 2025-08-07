-- Check Table Structure for Channel Removal
-- Execute this in Supabase SQL Editor to see actual column names

-- =============================================================================
-- STEP 1: CHECK YOUTUBE_CHANNELS TABLE STRUCTURE
-- =============================================================================

SELECT 
    'YOUTUBE_CHANNELS TABLE STRUCTURE' as table_name,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'youtube_channels' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- =============================================================================
-- STEP 2: CHECK ARTICLE_PREVIEWS TABLE STRUCTURE
-- =============================================================================

SELECT 
    'ARTICLE_PREVIEWS TABLE STRUCTURE' as table_name,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'article_previews' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- =============================================================================
-- STEP 3: CHECK ARTICLES TABLE STRUCTURE
-- =============================================================================

SELECT 
    'ARTICLES TABLE STRUCTURE' as table_name,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'articles' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- =============================================================================
-- STEP 4: CHECK SAMPLE DATA
-- =============================================================================

-- Sample youtube_channels data
SELECT 
    'SAMPLE YOUTUBE_CHANNELS DATA' as info,
    id,
    channel_id,
    channel_name,
    user_id,
    created_at
FROM youtube_channels 
LIMIT 3;

-- Sample article_previews data
SELECT 
    'SAMPLE ARTICLE_PREVIEWS DATA' as info,
    id,
    video_id,
    channel_name,
    user_id,
    created_at
FROM article_previews 
LIMIT 3;

-- Sample articles data
SELECT 
    'SAMPLE ARTICLES DATA' as info,
    id,
    channel_name,
    user_id,
    created_at
FROM articles 
LIMIT 3;
