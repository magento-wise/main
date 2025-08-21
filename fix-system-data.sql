-- Fix system data - only add what's missing
-- This will check existing data and add only what's needed

-- Step 1: Check current state
SELECT 
    'Current state' as check_type,
    (SELECT COUNT(*) FROM auth.users) as auth_users,
    (SELECT COUNT(*) FROM customers) as customers,
    (SELECT COUNT(*) FROM youtube_channels) as youtube_channels,
    (SELECT COUNT(*) FROM articles) as articles,
    (SELECT COUNT(*) FROM system_config) as system_config;

-- Step 2: Show all users
SELECT 
    'All users' as check_type,
    id,
    email,
    email_confirmed_at IS NOT NULL as email_confirmed,
    created_at
FROM auth.users
ORDER BY created_at DESC;

-- Step 3: Add missing system configuration (only if not exists)
INSERT INTO system_config (config_key, config_value) 
SELECT 'youtube_api_enabled', 'true'
WHERE NOT EXISTS (SELECT 1 FROM system_config WHERE config_key = 'youtube_api_enabled');

INSERT INTO system_config (config_key, config_value) 
SELECT 'article_generation_enabled', 'true'
WHERE NOT EXISTS (SELECT 1 FROM system_config WHERE config_key = 'article_generation_enabled');

INSERT INTO system_config (config_key, config_value) 
SELECT 'system_health_monitor_enabled', 'true'
WHERE NOT EXISTS (SELECT 1 FROM system_config WHERE config_key = 'system_health_monitor_enabled');

INSERT INTO system_config (config_key, config_value) 
SELECT 'cron_jobs_enabled', 'true'
WHERE NOT EXISTS (SELECT 1 FROM system_config WHERE config_key = 'cron_jobs_enabled');

INSERT INTO system_config (config_key, config_value) 
SELECT 'system_version', '2.0'
WHERE NOT EXISTS (SELECT 1 FROM system_config WHERE config_key = 'system_version');

INSERT INTO system_config (config_key, config_value) 
SELECT 'last_restore_date', NOW()::TEXT
WHERE NOT EXISTS (SELECT 1 FROM system_config WHERE config_key = 'last_restore_date');

SELECT 'System configuration checked/added' as status;

-- Step 4: Add missing system controls (only if not exists)
INSERT INTO system_controls (control_name, control_value, is_active) 
SELECT 'youtube_monitoring', 'enabled', true
WHERE NOT EXISTS (SELECT 1 FROM system_controls WHERE control_name = 'youtube_monitoring');

INSERT INTO system_controls (control_name, control_value, is_active) 
SELECT 'article_pipeline', 'enabled', true
WHERE NOT EXISTS (SELECT 1 FROM system_controls WHERE control_name = 'article_pipeline');

INSERT INTO system_controls (control_name, control_value, is_active) 
SELECT 'cron_jobs', 'enabled', true
WHERE NOT EXISTS (SELECT 1 FROM system_controls WHERE control_name = 'cron_jobs');

INSERT INTO system_controls (control_name, control_value, is_active) 
SELECT 'system_health_monitor', 'enabled', true
WHERE NOT EXISTS (SELECT 1 FROM system_controls WHERE control_name = 'system_health_monitor');

INSERT INTO system_controls (control_name, control_value, is_active) 
SELECT 'user_registration', 'enabled', true
WHERE NOT EXISTS (SELECT 1 FROM system_controls WHERE control_name = 'user_registration');

SELECT 'System controls checked/added' as status;

-- Step 5: Add missing API keys (only if not exists)
INSERT INTO platform_api_keys (platform_name, api_key, is_active) 
SELECT 'youtube', 'YOUR_YOUTUBE_API_KEY_HERE', true
WHERE NOT EXISTS (SELECT 1 FROM platform_api_keys WHERE platform_name = 'youtube');

INSERT INTO platform_api_keys (platform_name, api_key, is_active) 
SELECT 'openai', 'YOUR_OPENAI_API_KEY_HERE', true
WHERE NOT EXISTS (SELECT 1 FROM platform_api_keys WHERE platform_name = 'openai');

INSERT INTO platform_api_keys (platform_name, api_key, is_active) 
SELECT 'claude', 'YOUR_CLAUDE_API_KEY_HERE', true
WHERE NOT EXISTS (SELECT 1 FROM platform_api_keys WHERE platform_name = 'claude');

SELECT 'API keys checked/added' as status;

-- Step 6: Create access for all users (only if missing)
DO $$
DECLARE
    user_record RECORD;
BEGIN
    FOR user_record IN 
        SELECT id, email FROM auth.users ORDER BY created_at DESC
    LOOP
        RAISE NOTICE 'Checking access for user: % (%)', user_record.email, user_record.id;
        
        -- Create customer record if missing
        IF NOT EXISTS (SELECT 1 FROM customers WHERE user_id = user_record.id) THEN
            INSERT INTO customers (user_id, email, created_at, updated_at)
            VALUES (user_record.id, user_record.email, NOW(), NOW());
            RAISE NOTICE 'Customer record created for %', user_record.email;
        ELSE
            RAISE NOTICE 'Customer record already exists for %', user_record.email;
        END IF;
        
        -- Create owner access if missing
        IF NOT EXISTS (SELECT 1 FROM owner_config WHERE owner_user_id = user_record.id) THEN
            INSERT INTO owner_config (owner_user_id, created_at, updated_at)
            VALUES (user_record.id, NOW(), NOW());
            RAISE NOTICE 'Owner access created for %', user_record.email;
        ELSE
            RAISE NOTICE 'Owner access already exists for %', user_record.email;
        END IF;
        
        -- Ensure email is confirmed
        UPDATE auth.users
        SET email_confirmed_at = COALESCE(email_confirmed_at, NOW())
        WHERE id = user_record.id;
        
        RAISE NOTICE 'Email confirmation updated for %', user_record.email;
    END LOOP;
END $$;

SELECT 'User access checked/created' as status;

-- Step 7: Add sample data if none exists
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
WHERE NOT EXISTS (SELECT 1 FROM youtube_channels WHERE user_id = u.id)
ORDER BY u.created_at DESC
LIMIT 1;

-- Step 8: Add sample articles if none exists
INSERT INTO articles (user_id, youtube_channel_id, title, content, status)
SELECT 
    u.id,
    yc.id,
    'Sample Article: How to Grow Your YouTube Channel' as title,
    'This is a sample article content about growing your YouTube channel...' as content,
    'published' as status
FROM auth.users u
JOIN youtube_channels yc ON yc.user_id = u.id
WHERE NOT EXISTS (SELECT 1 FROM articles WHERE user_id = u.id)
ORDER BY u.created_at DESC
LIMIT 1;

-- Step 9: Show final results
SELECT 
    'FINAL SYSTEM STATUS' as check_type,
    (SELECT COUNT(*) FROM auth.users) as total_users,
    (SELECT COUNT(*) FROM customers) as total_customers,
    (SELECT COUNT(*) FROM owner_config) as total_owner_access,
    (SELECT COUNT(*) FROM youtube_channels) as total_channels,
    (SELECT COUNT(*) FROM articles) as total_articles,
    (SELECT COUNT(*) FROM system_config) as system_config_count;

-- Step 10: Show user access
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

-- Step 11: System ready check
SELECT 
    'SYSTEM READY STATUS' as check_type,
    CASE 
        WHEN (SELECT COUNT(*) FROM customers) > 0 
        AND (SELECT COUNT(*) FROM owner_config) > 0
        AND (SELECT COUNT(*) FROM system_config) > 0
        THEN '✅ SYSTEM READY - You can now log in and use the application'
        ELSE '❌ SYSTEM INCOMPLETE - Some components are missing'
    END as status;
