-- 🔍 DEBUG REPORTS CHANNELS ISSUE
-- Check why only yacov@ygl.co.il shows all channels

-- Step 1: Check youtube_channels table structure and data
SELECT 
    '📊 YOUTUBE CHANNELS TABLE STATUS' as section,
    COUNT(*) as total_channels,
    COUNT(user_id) as channels_with_user_id,
    COUNT(customer_id) as channels_with_customer_id,
    COUNT(CASE WHEN user_id IS NULL AND customer_id IS NOT NULL THEN 1 END) as missing_user_id
FROM youtube_channels;

-- Step 2: Check specific users and their channels
SELECT 
    '👤 CHANNELS BY USER' as section,
    c.full_name,
    c.email,
    c.user_id,
    COUNT(yc.id) as total_channels,
    COUNT(CASE WHEN yc.user_id IS NOT NULL THEN 1 END) as channels_with_user_id,
    COUNT(CASE WHEN yc.customer_id IS NOT NULL THEN 1 END) as channels_with_customer_id
FROM customers c
LEFT JOIN youtube_channels yc ON c.id = yc.customer_id
GROUP BY c.user_id, c.full_name, c.email
HAVING COUNT(yc.id) > 0
ORDER BY COUNT(yc.id) DESC;

-- Step 3: Check if user_id is properly populated in youtube_channels
SELECT 
    '🔍 SAMPLE YOUTUBE CHANNELS DATA' as section,
    yc.id,
    yc.channel_name,
    yc.customer_id,
    yc.user_id,
    c.full_name as customer_name,
    c.email as customer_email
FROM youtube_channels yc
LEFT JOIN customers c ON yc.customer_id = c.id
ORDER BY c.email, yc.channel_name
LIMIT 20;

-- Step 4: Check for missing user_id in youtube_channels
SELECT 
    '⚠️ CHANNELS MISSING USER_ID' as section,
    yc.channel_name,
    yc.customer_id,
    yc.user_id,
    c.full_name,
    c.email,
    c.user_id as customer_user_id
FROM youtube_channels yc
LEFT JOIN customers c ON yc.customer_id = c.id
WHERE yc.user_id IS NULL
LIMIT 10;

-- Step 5: Fix missing user_id in youtube_channels
UPDATE youtube_channels 
SET user_id = (
    SELECT c.user_id 
    FROM customers c 
    WHERE c.id = youtube_channels.customer_id
)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

-- Step 6: Verify the fix
SELECT 
    '✅ AFTER FIX - CHANNELS STATUS' as section,
    COUNT(*) as total_channels,
    COUNT(user_id) as channels_with_user_id,
    COUNT(customer_id) as channels_with_customer_id,
    COUNT(CASE WHEN user_id IS NULL AND customer_id IS NOT NULL THEN 1 END) as still_missing_user_id
FROM youtube_channels;