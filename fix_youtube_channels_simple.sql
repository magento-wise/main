-- =====================================================
-- SIMPLE FIX FOR YOUTUBE CHANNEL URLS
-- =====================================================
-- This script converts /channel/ URLs to @handle format
-- Works in any SQL editor - no shell commands needed
-- =====================================================

-- STEP 1: CREATE BACKUP (ALWAYS RUN THIS FIRST!)
-- =====================================================
CREATE TABLE IF NOT EXISTS youtube_channels_backup AS 
SELECT * FROM youtube_channels;

-- STEP 2: SHOW CURRENT STATE
-- =====================================================
SELECT 
    'CURRENT_STATE' as info,
    CASE 
        WHEN channel_url LIKE '%/channel/%' THEN 'OLD_FORMAT (/channel/)'
        WHEN channel_url LIKE '%/@%' THEN 'MODERN_FORMAT (@handle)'
        WHEN channel_url LIKE '%/c/%' THEN 'CUSTOM_FORMAT (/c/)'
        WHEN channel_url LIKE '%/user/%' THEN 'USER_FORMAT (/user/)'
        WHEN channel_url IS NULL THEN 'NULL_URL'
        ELSE 'OTHER_FORMAT'
    END as url_format,
    COUNT(*) as count
FROM youtube_channels 
WHERE channel_url IS NOT NULL
GROUP BY 
    CASE 
        WHEN channel_url LIKE '%/channel/%' THEN 'OLD_FORMAT (/channel/)'
        WHEN channel_url LIKE '%/@%' THEN 'MODERN_FORMAT (@handle)'
        WHEN channel_url LIKE '%/c/%' THEN 'CUSTOM_FORMAT (/c/)'
        WHEN channel_url LIKE '%/user/%' THEN 'USER_FORMAT (/user/)'
        WHEN channel_url IS NULL THEN 'NULL_URL'
        ELSE 'OTHER_FORMAT'
    END
ORDER BY count DESC;

-- STEP 3: SHOW PROBLEMATIC URLS
-- =====================================================
SELECT 
    'PROBLEMATIC_URLS' as info,
    id,
    channel_id,
    channel_name,
    channel_url,
    created_at
FROM youtube_channels 
WHERE channel_url LIKE '%/channel/%' 
   OR channel_url LIKE '%/c/%'
   OR channel_url LIKE '%/user/%'
   OR channel_url IS NULL
ORDER BY created_at DESC
LIMIT 20;

-- STEP 4: FIX CHANNELS WITH VALID NAMES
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
WHERE (channel_url LIKE '%/channel/%' 
    OR channel_url LIKE '%/c/%'
    OR channel_url LIKE '%/user/%'
    OR channel_url IS NULL)
  AND channel_name IS NOT NULL 
  AND channel_name != ''
  AND LENGTH(channel_name) > 2
  AND LENGTH(
    LOWER(
      REGEXP_REPLACE(
        REGEXP_REPLACE(channel_name, '[^a-zA-Z0-9]', '', 'g'),
        '\s+', '', 'g'
      )
    )
  ) >= 3;

-- STEP 5: FIX CHANNELS WITH SHORT OR PROBLEMATIC NAMES
-- =====================================================
UPDATE youtube_channels 
SET 
    channel_url = CONCAT('https://www.youtube.com/@channel_', 
        SUBSTRING(channel_id, 1, 8)
    ),
    updated_at = NOW()
WHERE (channel_url LIKE '%/channel/%' 
    OR channel_url LIKE '%/c/%'
    OR channel_url LIKE '%/user/%'
    OR channel_url IS NULL)
  AND (
    channel_name IS NULL 
    OR channel_name = '' 
    OR LENGTH(channel_name) <= 2
    OR LENGTH(
      LOWER(
        REGEXP_REPLACE(
          REGEXP_REPLACE(channel_name, '[^a-zA-Z0-9]', '', 'g'),
          '\s+', '', 'g'
        )
      )
    ) < 3
  );

-- STEP 6: HANDLE DUPLICATE HANDLES
-- =====================================================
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

-- STEP 7: SHOW RESULTS
-- =====================================================
SELECT 
    'AFTER_FIX' as info,
    CASE 
        WHEN channel_url LIKE '%/channel/%' THEN 'STILL_OLD_FORMAT'
        WHEN channel_url LIKE '%/@%' THEN 'MODERN_FORMAT'
        WHEN channel_url LIKE '%/c/%' THEN 'STILL_CUSTOM_FORMAT'
        WHEN channel_url LIKE '%/user/%' THEN 'STILL_USER_FORMAT'
        WHEN channel_url IS NULL THEN 'STILL_NULL'
        ELSE 'OTHER_FORMAT'
    END as url_format,
    COUNT(*) as count
FROM youtube_channels 
WHERE channel_url IS NOT NULL
GROUP BY 
    CASE 
        WHEN channel_url LIKE '%/channel/%' THEN 'STILL_OLD_FORMAT'
        WHEN channel_url LIKE '%/@%' THEN 'MODERN_FORMAT'
        WHEN channel_url LIKE '%/c/%' THEN 'STILL_CUSTOM_FORMAT'
        WHEN channel_url LIKE '%/user/%' THEN 'STILL_USER_FORMAT'
        WHEN channel_url IS NULL THEN 'STILL_NULL'
        ELSE 'OTHER_FORMAT'
    END
ORDER BY count DESC;

-- STEP 8: SHOW CONVERTED URLS
-- =====================================================
SELECT 
    'CONVERTED_SAMPLES' as info,
    id,
    channel_id,
    channel_name,
    channel_url,
    updated_at
FROM youtube_channels 
WHERE channel_url LIKE '%/@%'
ORDER BY updated_at DESC
LIMIT 10;

-- STEP 9: SHOW REMAINING ISSUES
-- =====================================================
SELECT 
    'REMAINING_ISSUES' as info,
    id,
    channel_id,
    channel_name,
    channel_url,
    created_at
FROM youtube_channels 
WHERE channel_url LIKE '%/channel/%' 
   OR channel_url LIKE '%/c/%'
   OR channel_url LIKE '%/user/%'
   OR channel_url IS NULL
ORDER BY created_at DESC;

-- STEP 10: SUCCESS SUMMARY
-- =====================================================
SELECT 
    'SUCCESS_SUMMARY' as info,
    COUNT(*) as total_channels,
    COUNT(CASE WHEN channel_url LIKE '%/@%' THEN 1 END) as modern_format,
    COUNT(CASE WHEN channel_url LIKE '%/channel/%' THEN 1 END) as old_format,
    ROUND(
        (COUNT(CASE WHEN channel_url LIKE '%/@%' THEN 1 END) * 100.0) / 
        COUNT(*), 2
    ) as success_rate_percent
FROM youtube_channels;

-- =====================================================
-- ROLLBACK (if needed)
-- =====================================================
-- To undo all changes, run:
-- 
-- UPDATE youtube_channels 
-- SET channel_url = backup.channel_url
-- FROM youtube_channels_backup backup
-- WHERE youtube_channels.id = backup.id;
-- 
-- DROP TABLE youtube_channels_backup;
-- =====================================================
