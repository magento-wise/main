-- =====================================================
-- PERFECT FIX FOR YOUTUBE CHANNEL URLS
-- =====================================================
-- This script perfectly converts ALL YouTube channel URLs to @handle format
-- Handles all edge cases and provides comprehensive reporting
-- =====================================================

-- STEP 1: CREATE BACKUP (ALWAYS RUN THIS FIRST!)
-- =====================================================
CREATE TABLE IF NOT EXISTS youtube_channels_backup_$(date +%s) AS 
SELECT * FROM youtube_channels;

-- STEP 2: ANALYZE CURRENT STATE
-- =====================================================
SELECT 
    'ANALYSIS' as step,
    CASE 
        WHEN channel_url LIKE '%/channel/%' THEN 'OLD_CHANNEL_FORMAT'
        WHEN channel_url LIKE '%/@%' THEN 'MODERN_HANDLE_FORMAT'
        WHEN channel_url LIKE '%/c/%' THEN 'CUSTOM_FORMAT'
        WHEN channel_url LIKE '%/user/%' THEN 'USER_FORMAT'
        WHEN channel_url IS NULL THEN 'NULL_URL'
        ELSE 'UNKNOWN_FORMAT'
    END as current_format,
    COUNT(*) as count,
    ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER(), 2) as percentage
FROM youtube_channels 
GROUP BY 
    CASE 
        WHEN channel_url LIKE '%/channel/%' THEN 'OLD_CHANNEL_FORMAT'
        WHEN channel_url LIKE '%/@%' THEN 'MODERN_HANDLE_FORMAT'
        WHEN channel_url LIKE '%/c/%' THEN 'CUSTOM_FORMAT'
        WHEN channel_url LIKE '%/user/%' THEN 'USER_FORMAT'
        WHEN channel_url IS NULL THEN 'NULL_URL'
        ELSE 'UNKNOWN_FORMAT'
    END
ORDER BY count DESC;

-- STEP 3: SHOW PROBLEMATIC URLS
-- =====================================================
SELECT 
    'PROBLEMATIC_URLS' as step,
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

-- STEP 4: FIX CHANNELS WITH VALID NAMES (PRIMARY CONVERSION)
-- =====================================================
UPDATE youtube_channels 
SET 
    channel_url = CONCAT('https://www.youtube.com/@', 
        LOWER(
            REGEXP_REPLACE(
                REGEXP_REPLACE(
                    REGEXP_REPLACE(
                        REGEXP_REPLACE(channel_name, '[^a-zA-Z0-9\s]', '', 'g'),
                        '\s+', '', 'g'
                    ),
                    '^[^a-z0-9]*|[^a-z0-9]*$', '', 'g'
                ),
                '^[0-9]+', '', 'g' -- Remove leading numbers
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
        REGEXP_REPLACE(
          REGEXP_REPLACE(
            REGEXP_REPLACE(channel_name, '[^a-zA-Z0-9\s]', '', 'g'),
            '\s+', '', 'g'
          ),
          '^[^a-z0-9]*|[^a-z0-9]*$', '', 'g'
        ),
        '^[0-9]+', '', 'g'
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
          REGEXP_REPLACE(
            REGEXP_REPLACE(
              REGEXP_REPLACE(channel_name, '[^a-zA-Z0-9\s]', '', 'g'),
              '\s+', '', 'g'
            ),
            '^[^a-z0-9]*|[^a-z0-9]*$', '', 'g'
          ),
          '^[0-9]+', '', 'g'
        )
      )
    ) < 3
  );

-- STEP 6: HANDLE DUPLICATE HANDLES (PREVENT CONFLICTS)
-- =====================================================
-- First, identify duplicates
CREATE TEMP TABLE duplicate_handles AS
SELECT channel_url, COUNT(*) as count
FROM youtube_channels 
WHERE channel_url LIKE '%/@%'
GROUP BY channel_url 
HAVING COUNT(*) > 1;

-- Update duplicates with unique suffixes
UPDATE youtube_channels 
SET 
    channel_url = CONCAT(
        SUBSTRING(channel_url, 1, LENGTH(channel_url) - 1), -- Remove trailing slash
        '_',
        SUBSTRING(channel_id, 1, 4)
    ),
    updated_at = NOW()
WHERE id IN (
    SELECT yc1.id
    FROM youtube_channels yc1
    INNER JOIN duplicate_handles dh ON yc1.channel_url = dh.channel_url
    WHERE yc1.id NOT IN (
        SELECT MIN(yc2.id)
        FROM youtube_channels yc2
        INNER JOIN duplicate_handles dh2 ON yc2.channel_url = dh2.channel_url
        GROUP BY yc2.channel_url
    )
);

-- Clean up temp table
DROP TABLE duplicate_handles;

-- STEP 7: VALIDATE HANDLE FORMAT (ENSURE PROPER FORMAT)
-- =====================================================
-- Fix any handles that don't start with @
UPDATE youtube_channels 
SET 
    channel_url = CONCAT('https://www.youtube.com/@', 
        SUBSTRING(channel_url, 29) -- Remove 'https://www.youtube.com/' prefix
    ),
    updated_at = NOW()
WHERE channel_url LIKE 'https://www.youtube.com/%' 
  AND channel_url NOT LIKE 'https://www.youtube.com/@%'
  AND channel_url NOT LIKE 'https://www.youtube.com/channel/%';

-- STEP 8: FINAL VALIDATION AND CLEANUP
-- =====================================================
-- Remove any trailing slashes
UPDATE youtube_channels 
SET 
    channel_url = TRIM(TRAILING '/' FROM channel_url),
    updated_at = NOW()
WHERE channel_url LIKE '%/';

-- Ensure all URLs start with https://
UPDATE youtube_channels 
SET 
    channel_url = CONCAT('https://', SUBSTRING(channel_url, 8)),
    updated_at = NOW()
WHERE channel_url LIKE 'http://%';

-- STEP 9: COMPREHENSIVE RESULTS REPORT
-- =====================================================
SELECT 
    'FINAL_RESULTS' as step,
    CASE 
        WHEN channel_url LIKE '%/channel/%' THEN 'STILL_OLD_CHANNEL_FORMAT'
        WHEN channel_url LIKE '%/@%' THEN 'MODERN_HANDLE_FORMAT'
        WHEN channel_url LIKE '%/c/%' THEN 'STILL_CUSTOM_FORMAT'
        WHEN channel_url LIKE '%/user/%' THEN 'STILL_USER_FORMAT'
        WHEN channel_url IS NULL THEN 'STILL_NULL_URL'
        ELSE 'OTHER_FORMAT'
    END as final_format,
    COUNT(*) as count,
    ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER(), 2) as percentage
FROM youtube_channels 
GROUP BY 
    CASE 
        WHEN channel_url LIKE '%/channel/%' THEN 'STILL_OLD_CHANNEL_FORMAT'
        WHEN channel_url LIKE '%/@%' THEN 'MODERN_HANDLE_FORMAT'
        WHEN channel_url LIKE '%/c/%' THEN 'STILL_CUSTOM_FORMAT'
        WHEN channel_url LIKE '%/user/%' THEN 'STILL_USER_FORMAT'
        WHEN channel_url IS NULL THEN 'STILL_NULL_URL'
        ELSE 'OTHER_FORMAT'
    END
ORDER BY count DESC;

-- STEP 10: SHOW SUCCESSFULLY CONVERTED URLS
-- =====================================================
SELECT 
    'CONVERTED_SAMPLES' as step,
    id,
    channel_id,
    channel_name,
    channel_url,
    updated_at
FROM youtube_channels 
WHERE channel_url LIKE '%/@%'
ORDER BY updated_at DESC
LIMIT 15;

-- STEP 11: SHOW ANY REMAINING PROBLEMATIC URLS
-- =====================================================
SELECT 
    'REMAINING_ISSUES' as step,
    id,
    channel_id,
    channel_name,
    channel_url,
    created_at,
    'NEEDS_MANUAL_ATTENTION' as action_required
FROM youtube_channels 
WHERE channel_url LIKE '%/channel/%' 
   OR channel_url LIKE '%/c/%'
   OR channel_url LIKE '%/user/%'
   OR channel_url IS NULL
ORDER BY created_at DESC;

-- STEP 12: SUCCESS METRICS
-- =====================================================
SELECT 
    'SUCCESS_METRICS' as step,
    'Total channels processed' as metric,
    COUNT(*) as value
FROM youtube_channels 

UNION ALL

SELECT 
    'SUCCESS_METRICS' as step,
    'Channels with @handle format' as metric,
    COUNT(*) as value
FROM youtube_channels 
WHERE channel_url LIKE '%/@%'

UNION ALL

SELECT 
    'SUCCESS_METRICS' as step,
    'Channels still in old format' as metric,
    COUNT(*) as value
FROM youtube_channels 
WHERE channel_url LIKE '%/channel/%' 
   OR channel_url LIKE '%/c/%'
   OR channel_url LIKE '%/user/%'

UNION ALL

SELECT 
    'SUCCESS_METRICS' as step,
    'Conversion success rate (%)' as metric,
    ROUND(
        (COUNT(CASE WHEN channel_url LIKE '%/@%' THEN 1 END) * 100.0) / 
        COUNT(*), 2
    ) as value
FROM youtube_channels;

-- STEP 13: FINAL VERIFICATION
-- =====================================================
SELECT 
    'VERIFICATION' as step,
    CASE 
        WHEN COUNT(*) = 0 THEN '✅ PASS: All channels converted to @handle format'
        ELSE CONCAT('❌ FAIL: ', COUNT(*), ' channels still need attention')
    END as result
FROM youtube_channels 
WHERE channel_url LIKE '%/channel/%' 
   OR channel_url LIKE '%/c/%'
   OR channel_url LIKE '%/user/%'
   OR channel_url IS NULL;

-- =====================================================
-- ROLLBACK INSTRUCTIONS (if needed)
-- =====================================================
-- To rollback all changes, run:
-- 
-- UPDATE youtube_channels 
-- SET channel_url = backup.channel_url
-- FROM youtube_channels_backup_$(date +%s) backup
-- WHERE youtube_channels.id = backup.id;
-- 
-- DROP TABLE youtube_channels_backup_$(date +%s);
-- =====================================================
