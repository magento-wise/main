-- AuthorityRank - Check Article_Previews Columns
-- This script checks what columns actually exist in article_previews table

SELECT 
    'ARTICLE_PREVIEWS_ACTUAL_COLUMNS' as info,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'article_previews'
ORDER BY ordinal_position;

-- Check what data we have in article_previews
SELECT 
    'ARTICLE_PREVIEWS_SAMPLE_DATA' as info,
    id,
    video_id,
    video_title,
    channel_name,
    summary,
    suggested_title,
    created_at
FROM article_previews 
WHERE video_id IS NOT NULL 
ORDER BY created_at DESC 
LIMIT 5;
