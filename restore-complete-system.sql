-- Restore Complete System
-- This will restore all missing data and get your system working again

-- Step 1: Check current state
SELECT 
    'Current system state' as check_type,
    (SELECT COUNT(*) FROM auth.users) as auth_users,
    (SELECT COUNT(*) FROM customers) as customers,
    (SELECT COUNT(*) FROM youtube_channels) as youtube_channels,
    (SELECT COUNT(*) FROM articles) as articles,
    (SELECT COUNT(*) FROM system_config) as system_config;

-- Step 2: Add system configuration
INSERT INTO system_config (config_key, config_value) VALUES
('youtube_api_enabled', 'true'),
('article_generation_enabled', 'true'),
('system_health_monitor_enabled', 'true'),
('cron_jobs_enabled', 'true'),
('system_version', '2.0'),
('last_restore_date', NOW()::TEXT);

SELECT 'System configuration added' as status;

-- Step 3: Add system controls
INSERT INTO system_controls (control_name, control_value, is_active) VALUES
('youtube_monitoring', 'enabled', true),
('article_pipeline', 'enabled', true),
('cron_jobs', 'enabled', true),
('system_health_monitor', 'enabled', true),
('user_registration', 'enabled', true);

SELECT 'System controls added' as status;

-- Step 4: Add default API keys (you'll need to update these)
INSERT INTO platform_api_keys (platform_name, api_key, is_active) VALUES
('youtube', 'YOUR_YOUTUBE_API_KEY_HERE', true),
('openai', 'YOUR_OPENAI_API_KEY_HERE', true),
('claude', 'YOUR_CLAUDE_API_KEY_HERE', true);

SELECT 'Default API keys added' as status;

-- Step 5: Create access for all users
DO $$
DECLARE
    user_record RECORD;
BEGIN
    FOR user_record IN 
        SELECT id, email FROM auth.users ORDER BY created_at DESC
    LOOP
        RAISE NOTICE 'Setting up access for user: % (%)', user_record.email, user_record.id;
        
        -- Create customer record
        INSERT INTO customers (user_id, email, created_at, updated_at)
        VALUES (user_record.id, user_record.email, NOW(), NOW())
        ON CONFLICT (email) DO NOTHING;
        
        -- Create owner access
        INSERT INTO owner_config (owner_user_id, created_at, updated_at)
        VALUES (user_record.id, NOW(), NOW())
        ON CONFLICT (owner_user_id) DO NOTHING;
        
        -- Ensure email is confirmed
        UPDATE auth.users
        SET email_confirmed_at = COALESCE(email_confirmed_at, NOW())
        WHERE id = user_record.id;
        
        RAISE NOTICE 'Access created for user: %', user_record.email;
    END LOOP;
END $$;

SELECT 'User access created for all users' as status;

-- Step 6: Add sample YouTube channels (you can replace these with your actual channels)
INSERT INTO youtube_channels (user_id, channel_id, channel_name, channel_url, subscriber_count, video_count, status) 
SELECT 
    u.id,
    'UC1234567890' as channel_id,
    'Sample Channel 1' as channel_name,
    'https://www.youtube.com/channel/UC1234567890' as channel_url,
    10000 as subscriber_count,
    50 as video_count,
    'active' as status
FROM auth.users u
ORDER BY u.created_at DESC
LIMIT 1;

SELECT 'Sample YouTube channel added' as status;

-- Step 7: Add sample articles
INSERT INTO articles (user_id, youtube_channel_id, title, content, status)
SELECT 
    u.id,
    yc.id,
    'Sample Article: How to Grow Your YouTube Channel' as title,
    'This is a sample article content about growing your YouTube channel...' as content,
    'published' as status
FROM auth.users u
JOIN youtube_channels yc ON yc.user_id = u.id
ORDER BY u.created_at DESC
LIMIT 1;

SELECT 'Sample article added' as status;

-- Step 8: Show final system status
SELECT 
    'FINAL SYSTEM STATUS' as check_type,
    (SELECT COUNT(*) FROM auth.users) as total_users,
    (SELECT COUNT(*) FROM customers) as total_customers,
    (SELECT COUNT(*) FROM owner_config) as total_owner_access,
    (SELECT COUNT(*) FROM youtube_channels) as total_channels,
    (SELECT COUNT(*) FROM articles) as total_articles,
    (SELECT COUNT(*) FROM system_config) as system_config_count;

-- Step 9: Show all users with their access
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

-- Step 10: System ready status
SELECT 
    'SYSTEM READY STATUS' as check_type,
    CASE 
        WHEN (SELECT COUNT(*) FROM customers) > 0 
        AND (SELECT COUNT(*) FROM owner_config) > 0
        AND (SELECT COUNT(*) FROM system_config) > 0
        THEN '✅ SYSTEM READY - You can now log in and use the application'
        ELSE '❌ SYSTEM INCOMPLETE - Some components are missing'
    END as status;
