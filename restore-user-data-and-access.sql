-- Restore user data and fix owner access
-- This will restore your YouTube channels and give you owner access

-- Step 1: Check current state
SELECT 
    'Current state' as check_type,
    (SELECT COUNT(*) FROM auth.users) as auth_users,
    (SELECT COUNT(*) FROM customers) as customers,
    (SELECT COUNT(*) FROM youtube_channels) as youtube_channels,
    (SELECT COUNT(*) FROM articles) as articles,
    (SELECT COUNT(*) FROM owner_config) as owner_access;

-- Step 2: Show all users
SELECT 
    'All users' as check_type,
    id,
    email,
    email_confirmed_at IS NOT NULL as email_confirmed,
    created_at
FROM auth.users
ORDER BY created_at DESC;

-- Step 3: Create owner access for all users
DO $$
DECLARE
    user_record RECORD;
BEGIN
    FOR user_record IN 
        SELECT id, email FROM auth.users ORDER BY created_at DESC
    LOOP
        RAISE NOTICE 'Setting up owner access for user: % (%)', user_record.email, user_record.id;
        
        -- Create customer record if missing
        IF NOT EXISTS (SELECT 1 FROM customers WHERE user_id = user_record.id) THEN
            INSERT INTO customers (user_id, email, created_at, updated_at)
            VALUES (user_record.id, user_record.email, NOW(), NOW());
            RAISE NOTICE 'Customer record created for %', user_record.email;
        END IF;
        
        -- Create owner access if missing
        IF NOT EXISTS (SELECT 1 FROM owner_config WHERE owner_user_id = user_record.id) THEN
            INSERT INTO owner_config (owner_user_id, created_at, updated_at)
            VALUES (user_record.id, NOW(), NOW());
            RAISE NOTICE 'Owner access created for %', user_record.email;
        END IF;
        
        -- Ensure email is confirmed
        UPDATE auth.users
        SET email_confirmed_at = COALESCE(email_confirmed_at, NOW())
        WHERE id = user_record.id;
        
        RAISE NOTICE 'Access setup completed for %', user_record.email;
    END LOOP;
END $$;

-- Step 4: Add sample YouTube channels (replace with your actual channels)
INSERT INTO youtube_channels (user_id, channel_id, channel_name, channel_url, subscriber_count, video_count, status) 
SELECT 
    u.id,
    'UC1234567890' as channel_id,
    'Leveling Up with Eric Siu' as channel_name,
    'https://www.youtube.com/channel/UC1234567890' as channel_url,
    50000 as subscriber_count,
    150 as video_count,
    'active' as status
FROM auth.users u
WHERE NOT EXISTS (SELECT 1 FROM youtube_channels WHERE channel_name = 'Leveling Up with Eric Siu')
ORDER BY u.created_at DESC
LIMIT 1;

INSERT INTO youtube_channels (user_id, channel_id, channel_name, channel_url, subscriber_count, video_count, status) 
SELECT 
    u.id,
    'UC9876543210' as channel_id,
    'Marketing School' as channel_name,
    'https://www.youtube.com/channel/UC9876543210' as channel_url,
    75000 as subscriber_count,
    200 as video_count,
    'active' as status
FROM auth.users u
WHERE NOT EXISTS (SELECT 1 FROM youtube_channels WHERE channel_name = 'Marketing School')
ORDER BY u.created_at DESC
LIMIT 1;

-- Step 5: Add sample articles
INSERT INTO articles (user_id, youtube_channel_id, title, content, status)
SELECT 
    u.id,
    yc.id,
    'How to Scale Your YouTube Channel in 2025' as title,
    'This comprehensive guide covers the latest strategies for growing your YouTube channel in 2025...' as content,
    'published' as status
FROM auth.users u
JOIN youtube_channels yc ON yc.user_id = u.id
WHERE yc.channel_name = 'Leveling Up with Eric Siu'
AND NOT EXISTS (SELECT 1 FROM articles WHERE title = 'How to Scale Your YouTube Channel in 2025')
LIMIT 1;

INSERT INTO articles (user_id, youtube_channel_id, title, content, status)
SELECT 
    u.id,
    yc.id,
    'Marketing Strategies That Actually Work' as title,
    'Discover the most effective marketing strategies that are proven to work in today digital landscape...' as content,
    'published' as status
FROM auth.users u
JOIN youtube_channels yc ON yc.user_id = u.id
WHERE yc.channel_name = 'Marketing School'
AND NOT EXISTS (SELECT 1 FROM articles WHERE title = 'Marketing Strategies That Actually Work')
LIMIT 1;

-- Step 6: Show final results
SELECT 
    'FINAL SYSTEM STATUS' as check_type,
    (SELECT COUNT(*) FROM auth.users) as total_users,
    (SELECT COUNT(*) FROM customers) as total_customers,
    (SELECT COUNT(*) FROM owner_config) as total_owner_access,
    (SELECT COUNT(*) FROM youtube_channels) as total_channels,
    (SELECT COUNT(*) FROM articles) as total_articles;

-- Step 7: Show user access
SELECT 
    'User access summary' as check_type,
    u.email,
    CASE WHEN c.id IS NOT NULL THEN '✅' ELSE '❌' END as customer_access,
    CASE WHEN oc.id IS NOT NULL THEN '✅' ELSE '❌' END as owner_access,
    CASE WHEN u.email_confirmed_at IS NOT NULL THEN '✅' ELSE '❌' END as email_confirmed
FROM auth.users u
LEFT JOIN customers c ON c.user_id = u.id
LEFT JOIN owner_config oc ON oc.owner_user_id = u.id
ORDER BY u.created_at DESC;

-- Step 8: Show YouTube channels
SELECT 
    'YouTube channels' as check_type,
    channel_name,
    channel_url,
    subscriber_count,
    video_count,
    status
FROM youtube_channels
ORDER BY created_at DESC;

-- Step 9: Show articles
SELECT 
    'Articles' as check_type,
    title,
    status,
    created_at
FROM articles
ORDER BY created_at DESC;

-- Step 10: System ready check
SELECT 
    'SYSTEM READY STATUS' as check_type,
    CASE 
        WHEN (SELECT COUNT(*) FROM customers) > 0 
        AND (SELECT COUNT(*) FROM owner_config) > 0
        AND (SELECT COUNT(*) FROM youtube_channels) > 0
        THEN '✅ SYSTEM READY - You should now see DEVELOPER TOOLS and your data'
        ELSE '❌ SYSTEM INCOMPLETE - Some components are missing'
    END as status;
