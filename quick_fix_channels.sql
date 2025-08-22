-- =====================================================
-- QUICK FIX: ALL YOUTUBE CHANNEL URLS TO @HANDLE FORMAT
-- =====================================================
-- One-click solution to convert all channel URLs to modern format
-- =====================================================

-- Create backup
CREATE TABLE IF NOT EXISTS youtube_channels_backup AS 
SELECT * FROM youtube_channels;

-- Fix all problematic URLs in one go
UPDATE youtube_channels 
SET 
    channel_url = CASE 
        -- For channels with good names, create handle from name
        WHEN channel_name IS NOT NULL 
             AND channel_name != '' 
             AND LENGTH(channel_name) > 2
             AND LENGTH(
                 LOWER(
                     REGEXP_REPLACE(
                         REGEXP_REPLACE(channel_name, '[^a-zA-Z0-9]', '', 'g'),
                         '\s+', '', 'g'
                     )
                 )
             ) >= 3
        THEN CONCAT('https://www.youtube.com/@', 
            LOWER(
                REGEXP_REPLACE(
                    REGEXP_REPLACE(channel_name, '[^a-zA-Z0-9]', '', 'g'),
                    '\s+', '', 'g'
                )
            )
        )
        -- For channels with bad names, use channel ID
        ELSE CONCAT('https://www.youtube.com/@channel_', 
            SUBSTRING(channel_id, 1, 8)
        )
    END,
    updated_at = NOW()
WHERE channel_url LIKE '%/channel/%' 
   OR channel_url LIKE '%/c/%'
   OR channel_url LIKE '%/user/%'
   OR channel_url IS NULL;

-- Handle duplicates by adding unique suffixes
UPDATE youtube_channels 
SET 
    channel_url = CONCAT(
        SUBSTRING(channel_url, 1, LENGTH(channel_url) - 1),
        '_',
        SUBSTRING(channel_id, 1, 4)
    ),
    updated_at = NOW()
WHERE id IN (
    SELECT yc1.id
    FROM youtube_channels yc1
    INNER JOIN youtube_channels yc2 ON 
        yc1.channel_url = yc2.channel_url 
        AND yc1.id != yc2.id
        AND yc1.channel_url LIKE '%/@%'
        AND yc1.id > yc2.id
);

-- Show results
SELECT 
    'FIXED' as status,
    COUNT(*) as total_channels,
    COUNT(CASE WHEN channel_url LIKE '%/@%' THEN 1 END) as modern_format,
    COUNT(CASE WHEN channel_url LIKE '%/channel/%' THEN 1 END) as old_format,
    ROUND(
        (COUNT(CASE WHEN channel_url LIKE '%/@%' THEN 1 END) * 100.0) / 
        COUNT(*), 2
    ) as success_rate
FROM youtube_channels;
