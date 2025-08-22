-- =====================================================
-- SIMPLE FIX FOR YOUTUBE CHANNEL URLS
-- =====================================================
-- This script converts /channel/ URLs to @handle format
-- Run each section separately in your SQL editor
-- =====================================================

-- SECTION 1: BACKUP (Run this first!)
-- =====================================================
CREATE TABLE IF NOT EXISTS youtube_channels_backup AS 
SELECT * FROM youtube_channels;

-- SECTION 2: CHECK CURRENT STATE (Run this to see what needs fixing)
-- =====================================================
SELECT 
    'Current URL Formats' as info,
    CASE 
        WHEN channel_url LIKE '%/channel/%' THEN 'OLD_FORMAT (/channel/)'
        WHEN channel_url LIKE '%/@%' THEN 'MODERN_FORMAT (@handle)'
        ELSE 'OTHER_FORMAT'
    END as url_format,
    COUNT(*) as count
FROM youtube_channels 
WHERE channel_url IS NOT NULL
GROUP BY 
    CASE 
        WHEN channel_url LIKE '%/channel/%' THEN 'OLD_FORMAT (/channel/)'
        WHEN channel_url LIKE '%/@%' THEN 'MODERN_FORMAT (@handle)'
        ELSE 'OTHER_FORMAT'
    END
ORDER BY count DESC;

-- SECTION 3: SHOW OLD FORMAT URLS (Run this to see what will be fixed)
-- =====================================================
SELECT 
    id,
    channel_id,
    channel_name,
    channel_url,
    created_at
FROM youtube_channels 
WHERE channel_url LIKE '%/channel/%'
ORDER BY created_at DESC
LIMIT 20;

-- SECTION 4: FIX CHANNELS WITH GOOD NAMES (Run this to convert)
-- =====================================================
UPDATE youtube_channels 
SET 
    channel_url = CONCAT('https://www.youtube.com/@', 
        LOWER(
            REGEXP_REPLACE(
                REGEXP_REPLACE(channel_name, '[^a-zA-Z0-9]', '', 'g'),
                '\s+', '', 'g'
            )
        )
    ),
    updated_at = NOW()
WHERE channel_url LIKE '%/channel/%' 
  AND channel_name IS NOT NULL 
  AND channel_name != ''
  AND LENGTH(channel_name) > 2;

-- SECTION 5: FIX CHANNELS WITH BAD NAMES (Run this for problematic names)
-- =====================================================
UPDATE youtube_channels 
SET 
    channel_url = CONCAT('https://www.youtube.com/@channel_', 
        SUBSTRING(channel_id, 1, 8)
    ),
    updated_at = NOW()
WHERE channel_url LIKE '%/channel/%' 
  AND (channel_name IS NULL OR channel_name = '' OR LENGTH(channel_name) <= 2);

-- SECTION 6: CHECK RESULTS (Run this to verify the fix)
-- =====================================================
SELECT 
    'After Fix - URL Formats' as info,
    CASE 
        WHEN channel_url LIKE '%/channel/%' THEN 'OLD_FORMAT (/channel/)'
        WHEN channel_url LIKE '%/@%' THEN 'MODERN_FORMAT (@handle)'
        ELSE 'OTHER_FORMAT'
    END as url_format,
    COUNT(*) as count
FROM youtube_channels 
WHERE channel_url IS NOT NULL
GROUP BY 
    CASE 
        WHEN channel_url LIKE '%/channel/%' THEN 'OLD_FORMAT (/channel/)'
        WHEN channel_url LIKE '%/@%' THEN 'MODERN_FORMAT (@handle)'
        ELSE 'OTHER_FORMAT'
    END
ORDER BY count DESC;

-- SECTION 7: SHOW CONVERTED URLS (Run this to see the results)
-- =====================================================
SELECT 
    id,
    channel_id,
    channel_name,
    channel_url,
    updated_at
FROM youtube_channels 
WHERE channel_url LIKE '%/@%'
ORDER BY updated_at DESC
LIMIT 10;

-- SECTION 8: CHECK FOR REMAINING OLD FORMAT (Run this to see if any remain)
-- =====================================================
SELECT 
    'Remaining old format URLs' as info,
    COUNT(*) as count
FROM youtube_channels 
WHERE channel_url LIKE '%/channel/%';

-- =====================================================
-- ROLLBACK (Only run if you need to undo the changes)
-- =====================================================
-- UPDATE youtube_channels 
-- SET channel_url = backup.channel_url
-- FROM youtube_channels_backup backup
-- WHERE youtube_channels.id = backup.id;
-- 
-- DROP TABLE youtube_channels_backup;
-- =====================================================
