-- =====================================================
-- FIX YOUTUBE CHANNEL URLS: /channel/ to @handle format
-- =====================================================
-- This script converts all YouTube channel URLs from the old /channel/ format
-- to the modern @handle format in the youtube_channels table
-- =====================================================

-- Step 1: Create a backup table before making changes
CREATE TABLE IF NOT EXISTS youtube_channels_backup AS 
SELECT * FROM youtube_channels;

-- Step 2: Show current state and statistics
SELECT 
    'BEFORE_FIX' as status,
    CASE 
        WHEN channel_url LIKE '%/channel/%' THEN 'OLD_FORMAT (/channel/)'
        WHEN channel_url LIKE '%/@%' THEN 'MODERN_FORMAT (@handle)'
        WHEN channel_url LIKE '%/c/%' THEN 'CUSTOM_FORMAT (/c/)'
        WHEN channel_url LIKE '%/user/%' THEN 'USER_FORMAT (/user/)'
        ELSE 'OTHER_FORMAT'
    END as url_format,
    COUNT(*) as count,
    ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER(), 2) as percentage
FROM youtube_channels 
WHERE channel_url IS NOT NULL
GROUP BY 
    CASE 
        WHEN channel_url LIKE '%/channel/%' THEN 'OLD_FORMAT (/channel/)'
        WHEN channel_url LIKE '%/@%' THEN 'MODERN_FORMAT (@handle)'
        WHEN channel_url LIKE '%/c/%' THEN 'CUSTOM_FORMAT (/c/)'
        WHEN channel_url LIKE '%/user/%' THEN 'USER_FORMAT (/user/)'
        ELSE 'OTHER_FORMAT'
    END
ORDER BY count DESC;

-- Step 3: Show sample of old format URLs that will be fixed
SELECT 
    'OLD_FORMAT_SAMPLES' as status,
    id,
    channel_id,
    channel_name,
    channel_url,
    created_at
FROM youtube_channels 
WHERE channel_url LIKE '%/channel/%'
ORDER BY created_at DESC
LIMIT 10;

-- Step 4: Fix URLs for channels with valid channel names
-- Convert channel names to handle format (lowercase, no spaces, no special chars)
UPDATE youtube_channels 
SET 
    channel_url = CONCAT('https://www.youtube.com/@', 
        LOWER(
            REGEXP_REPLACE(
                REGEXP_REPLACE(
                    REGEXP_REPLACE(channel_name, '[^a-zA-Z0-9\s]', '', 'g'),
                    '\s+', '', 'g'
                ),
                '^[^a-z0-9]*|[^a-z0-9]*$', '', 'g'
            )
        )
    ),
    updated_at = NOW()
WHERE channel_url LIKE '%/channel/%' 
  AND channel_name IS NOT NULL 
  AND channel_name != ''
  AND LENGTH(channel_name) > 0
  AND LENGTH(
    LOWER(
      REGEXP_REPLACE(
        REGEXP_REPLACE(
          REGEXP_REPLACE(channel_name, '[^a-zA-Z0-9\s]', '', 'g'),
          '\s+', '', 'g'
        ),
        '^[^a-z0-9]*|[^a-z0-9]*$', '', 'g'
      )
    )
  ) >= 3;

-- Step 5: Fix URLs for channels with short or problematic names
-- Use channel ID as fallback for handles
UPDATE youtube_channels 
SET 
    channel_url = CONCAT('https://www.youtube.com/@channel_', 
        SUBSTRING(channel_id, 1, 8)
    ),
    updated_at = NOW()
WHERE channel_url LIKE '%/channel/%' 
  AND (
    channel_name IS NULL 
    OR channel_name = '' 
    OR LENGTH(channel_name) = 0
    OR LENGTH(
      LOWER(
        REGEXP_REPLACE(
          REGEXP_REPLACE(
            REGEXP_REPLACE(channel_name, '[^a-zA-Z0-9\s]', '', 'g'),
            '\s+', '', 'g'
          ),
          '^[^a-z0-9]*|[^a-z0-9]*$', '', 'g'
        )
      )
    ) < 3
  );

-- Step 6: Handle duplicate handles by adding unique suffixes
-- This prevents conflicts when multiple channels have similar names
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
    INNER JOIN youtube_channels yc2 ON 
        yc1.channel_url = yc2.channel_url 
        AND yc1.id != yc2.id
        AND yc1.channel_url LIKE '%/@%'
        AND yc1.updated_at > yc2.updated_at -- Only update the newer record
);

-- Step 7: Show results after the fix
SELECT 
    'AFTER_FIX' as status,
    CASE 
        WHEN channel_url LIKE '%/channel/%' THEN 'OLD_FORMAT (/channel/)'
        WHEN channel_url LIKE '%/@%' THEN 'MODERN_FORMAT (@handle)'
        WHEN channel_url LIKE '%/c/%' THEN 'CUSTOM_FORMAT (/c/)'
        WHEN channel_url LIKE '%/user/%' THEN 'USER_FORMAT (/user/)'
        ELSE 'OTHER_FORMAT'
    END as url_format,
    COUNT(*) as count,
    ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER(), 2) as percentage
FROM youtube_channels 
WHERE channel_url IS NOT NULL
GROUP BY 
    CASE 
        WHEN channel_url LIKE '%/channel/%' THEN 'OLD_FORMAT (/channel/)'
        WHEN channel_url LIKE '%/@%' THEN 'MODERN_FORMAT (@handle)'
        WHEN channel_url LIKE '%/c/%' THEN 'CUSTOM_FORMAT (/c/)'
        WHEN channel_url LIKE '%/user/%' THEN 'USER_FORMAT (/user/)'
        ELSE 'OTHER_FORMAT'
    END
ORDER BY count DESC;

-- Step 8: Show sample of converted URLs
SELECT 
    'CONVERTED_SAMPLES' as status,
    id,
    channel_id,
    channel_name,
    channel_url,
    updated_at
FROM youtube_channels 
WHERE channel_url LIKE '%/@%'
ORDER BY updated_at DESC
LIMIT 10;

-- Step 9: Show any remaining old format URLs that need manual attention
SELECT 
    'REMAINING_OLD_FORMAT' as status,
    id,
    channel_id,
    channel_name,
    channel_url,
    created_at,
    'NEEDS_MANUAL_ATTENTION' as action_required
FROM youtube_channels 
WHERE channel_url LIKE '%/channel/%'
ORDER BY created_at DESC;

-- Step 10: Summary report
SELECT 
    'SUMMARY_REPORT' as report_type,
    'Total channels processed' as metric,
    COUNT(*) as value
FROM youtube_channels 
WHERE channel_url IS NOT NULL

UNION ALL

SELECT 
    'SUMMARY_REPORT' as report_type,
    'Channels converted to @handle format' as metric,
    COUNT(*) as value
FROM youtube_channels 
WHERE channel_url LIKE '%/@%'

UNION ALL

SELECT 
    'SUMMARY_REPORT' as report_type,
    'Channels still in old format' as metric,
    COUNT(*) as value
FROM youtube_channels 
WHERE channel_url LIKE '%/channel/%'

UNION ALL

SELECT 
    'SUMMARY_REPORT' as report_type,
    'Conversion success rate (%)' as metric,
    ROUND(
        (COUNT(CASE WHEN channel_url LIKE '%/@%' THEN 1 END) * 100.0) / 
        COUNT(*), 2
    ) as value
FROM youtube_channels 
WHERE channel_url IS NOT NULL;

-- Step 11: Verification query - check for any issues
SELECT 
    'VERIFICATION' as check_type,
    CASE 
        WHEN COUNT(*) = 0 THEN 'PASS: No old format URLs remaining'
        ELSE CONCAT('FAIL: ', COUNT(*), ' old format URLs still exist')
    END as result
FROM youtube_channels 
WHERE channel_url LIKE '%/channel/%';

-- =====================================================
-- ROLLBACK INSTRUCTIONS (if needed)
-- =====================================================
-- If you need to rollback the changes, run:
-- 
-- UPDATE youtube_channels 
-- SET channel_url = backup.channel_url
-- FROM youtube_channels_backup backup
-- WHERE youtube_channels.id = backup.id;
-- 
-- DROP TABLE youtube_channels_backup;
-- =====================================================
