-- Advanced Fix for YouTube Channel URLs: Convert from /channel/ format to @handle format
-- This script provides more sophisticated conversion logic

-- Step 1: Create a temporary table to store the conversion mapping
CREATE TEMP TABLE channel_url_conversions AS
SELECT 
    id,
    channel_id,
    channel_name,
    channel_url,
    CASE 
        WHEN channel_url LIKE '%/channel/%' THEN 'OLD_FORMAT'
        WHEN channel_url LIKE '%/@%' THEN 'MODERN_FORMAT'
        ELSE 'OTHER_FORMAT'
    END as current_format
FROM youtube_channels 
WHERE channel_url IS NOT NULL;

-- Step 2: Show current distribution
SELECT 
    current_format,
    COUNT(*) as count,
    ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER(), 2) as percentage
FROM channel_url_conversions
GROUP BY current_format
ORDER BY count DESC;

-- Step 3: Generate new URLs based on channel names
-- This creates handles from channel names by removing special characters and converting to lowercase
UPDATE youtube_channels 
SET channel_url = CONCAT('https://www.youtube.com/@', 
    LOWER(
        REGEXP_REPLACE(
            REGEXP_REPLACE(
                REGEXP_REPLACE(channel_name, '[^a-zA-Z0-9\s]', '', 'g'),
                '\s+', '', 'g'
            ),
            '^[^a-z0-9]*|[^a-z0-9]*$', '', 'g'
        )
    )
)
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
  ) > 0;

-- Step 4: Handle channels with very short or problematic names
-- For channels with names that are too short or contain only special characters
UPDATE youtube_channels 
SET channel_url = CONCAT('https://www.youtube.com/@channel_', 
    SUBSTRING(channel_id, 1, 8)
)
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

-- Step 5: Handle duplicate handles by adding channel ID suffix
-- This prevents conflicts when multiple channels have similar names
UPDATE youtube_channels 
SET channel_url = CONCAT(
    SUBSTRING(channel_url, 1, LENGTH(channel_url) - 1), -- Remove trailing slash
    '_',
    SUBSTRING(channel_id, 1, 4)
)
WHERE id IN (
    SELECT yc1.id
    FROM youtube_channels yc1
    INNER JOIN youtube_channels yc2 ON 
        yc1.channel_url = yc2.channel_url 
        AND yc1.id != yc2.id
        AND yc1.channel_url LIKE '%/@%'
);

-- Step 6: Final verification and summary
SELECT 
    'AFTER_CONVERSION' as status,
    CASE 
        WHEN channel_url LIKE '%/channel/%' THEN 'OLD_FORMAT'
        WHEN channel_url LIKE '%/@%' THEN 'MODERN_FORMAT'
        ELSE 'OTHER_FORMAT'
    END as url_format,
    COUNT(*) as count,
    ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER(), 2) as percentage
FROM youtube_channels 
WHERE channel_url IS NOT NULL
GROUP BY 
    CASE 
        WHEN channel_url LIKE '%/channel/%' THEN 'OLD_FORMAT'
        WHEN channel_url LIKE '%/@%' THEN 'MODERN_FORMAT'
        ELSE 'OTHER_FORMAT'
    END
ORDER BY count DESC;

-- Step 7: Show sample of converted URLs
SELECT 
    id,
    channel_id,
    channel_name,
    channel_url,
    created_at
FROM youtube_channels 
WHERE channel_url LIKE '%/@%'
ORDER BY updated_at DESC NULLS LAST, created_at DESC
LIMIT 10;

-- Step 8: Show any remaining old format URLs that need manual attention
SELECT 
    id,
    channel_id,
    channel_name,
    channel_url,
    created_at,
    'NEEDS_MANUAL_ATTENTION' as status
FROM youtube_channels 
WHERE channel_url LIKE '%/channel/%'
ORDER BY created_at DESC;

-- Step 9: Clean up temporary table
DROP TABLE channel_url_conversions;
