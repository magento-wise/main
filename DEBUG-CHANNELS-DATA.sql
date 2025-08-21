-- 🔍 DEBUG YOUTUBE CHANNELS DATA
-- Check why other users don't show all their channels

-- Step 1: Check total channels per user
SELECT 
    '📊 CHANNELS PER USER' as section,
    c.full_name as user_name,
    c.email,
    COUNT(yc.id) as total_channels,
    STRING_AGG(yc.channel_name, ', ') as channel_names
FROM customers c
LEFT JOIN youtube_channels yc ON c.user_id = yc.user_id
GROUP BY c.user_id, c.full_name, c.email
HAVING COUNT(yc.id) > 0
ORDER BY COUNT(yc.id) DESC;

-- Step 2: Check specific users with multiple channels
SELECT 
    '🔍 USERS WITH MULTIPLE CHANNELS' as section,
    c.full_name as user_name,
    c.email,
    COUNT(yc.id) as channel_count
FROM customers c
LEFT JOIN youtube_channels yc ON c.user_id = yc.user_id
GROUP BY c.user_id, c.full_name, c.email
HAVING COUNT(yc.id) > 1
ORDER BY COUNT(yc.id) DESC;

-- Step 3: Check raw youtube_channels data
SELECT 
    '📺 RAW YOUTUBE CHANNELS DATA' as section,
    yc.user_id,
    c.full_name as user_name,
    c.email,
    yc.channel_name,
    yc.subscriber_count,
    yc.active_status,
    yc.created_at
FROM youtube_channels yc
LEFT JOIN customers c ON yc.user_id = c.user_id
ORDER BY c.full_name, yc.created_at;

-- Step 4: Check for data inconsistencies
SELECT 
    '⚠️ DATA ISSUES CHECK' as section,
    COUNT(CASE WHEN yc.user_id IS NULL THEN 1 END) as channels_without_user,
    COUNT(CASE WHEN c.user_id IS NULL THEN 1 END) as users_without_customer_record,
    COUNT(CASE WHEN yc.channel_name IS NULL OR yc.channel_name = '' THEN 1 END) as channels_without_name
FROM youtube_channels yc
FULL OUTER JOIN customers c ON yc.user_id = c.user_id;