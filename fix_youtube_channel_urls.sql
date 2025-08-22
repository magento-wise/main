-- Fix YouTube Channel URLs: Convert from /channel/ format to @handle format
-- This script updates existing records in the youtube_channels table

-- Step 1: First, let's see what we're working with
SELECT 
    id,
    channel_id,
    channel_name,
    channel_url,
    CASE 
        WHEN channel_url LIKE '%/channel/%' THEN 'OLD_FORMAT'
        WHEN channel_url LIKE '%/@%' THEN 'MODERN_FORMAT'
        ELSE 'OTHER_FORMAT'
    END as url_format,
    COUNT(*) OVER() as total_records
FROM youtube_channels 
WHERE channel_url IS NOT NULL
ORDER BY created_at DESC
LIMIT 20;

-- Step 2: Update channel URLs that are in the old /channel/ format
-- For channels that have a channel_name, we'll create a handle from the name
UPDATE youtube_channels 
SET channel_url = CONCAT('https://www.youtube.com/@', 
    LOWER(
        REGEXP_REPLACE(
            REGEXP_REPLACE(channel_name, '[^a-zA-Z0-9]', '', 'g'),
            '^[^a-z0-9]*|[^a-z0-9]*$', '', 'g'
        )
    )
)
WHERE channel_url LIKE '%/channel/%' 
  AND channel_name IS NOT NULL 
  AND channel_name != ''
  AND LENGTH(channel_name) > 0;

-- Step 3: For channels without a channel_name, we'll keep the channel ID but use a more descriptive format
-- This is a fallback for channels where we can't determine the handle
UPDATE youtube_channels 
SET channel_url = CONCAT('https://www.youtube.com/@channel_', 
    SUBSTRING(channel_id, 1, 8)
)
WHERE channel_url LIKE '%/channel/%' 
  AND (channel_name IS NULL OR channel_name = '' OR LENGTH(channel_name) = 0);

-- Step 4: Verify the changes
SELECT 
    id,
    channel_id,
    channel_name,
    channel_url,
    CASE 
        WHEN channel_url LIKE '%/channel/%' THEN 'OLD_FORMAT'
        WHEN channel_url LIKE '%/@%' THEN 'MODERN_FORMAT'
        ELSE 'OTHER_FORMAT'
    END as url_format
FROM youtube_channels 
WHERE channel_url IS NOT NULL
ORDER BY updated_at DESC NULLS LAST, created_at DESC
LIMIT 20;

-- Step 5: Count the results
SELECT 
    CASE 
        WHEN channel_url LIKE '%/channel/%' THEN 'OLD_FORMAT'
        WHEN channel_url LIKE '%/@%' THEN 'MODERN_FORMAT'
        ELSE 'OTHER_FORMAT'
    END as url_format,
    COUNT(*) as count
FROM youtube_channels 
WHERE channel_url IS NOT NULL
GROUP BY 
    CASE 
        WHEN channel_url LIKE '%/channel/%' THEN 'OLD_FORMAT'
        WHEN channel_url LIKE '%/@%' THEN 'MODERN_FORMAT'
        ELSE 'OTHER_FORMAT'
    END
ORDER BY count DESC;

-- Step 6: Show any remaining old format URLs that need manual attention
SELECT 
    id,
    channel_id,
    channel_name,
    channel_url,
    created_at
FROM youtube_channels 
WHERE channel_url LIKE '%/channel/%'
ORDER BY created_at DESC;
