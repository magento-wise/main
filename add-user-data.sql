-- Add user data and test the system
-- All tables and functions are created, now let's add data

-- Step 1: Add default system configuration
INSERT INTO system_config (config_key, config_value) VALUES
('youtube_api_enabled', 'true'),
('article_generation_enabled', 'true'),
('system_health_monitor_enabled', 'true'),
('cron_jobs_enabled', 'true');

SELECT 'System configuration added' as status;

INSERT INTO system_controls (control_name, control_value, is_active) VALUES
('youtube_monitoring', 'enabled', true),
('article_pipeline', 'enabled', true),
('cron_jobs', 'enabled', true),
('system_health_monitor', 'enabled', true);

SELECT 'System controls added' as status;

-- Step 2: Add default API keys (you'll need to update these with real keys)
INSERT INTO platform_api_keys (platform_name, api_key, is_active) VALUES
('youtube', 'YOUR_YOUTUBE_API_KEY_HERE', true),
('openai', 'YOUR_OPENAI_API_KEY_HERE', true);

SELECT 'Default API keys added' as status;

-- Step 3: Fix current user access
DO $$
DECLARE
    current_user_id UUID;
    current_user_email TEXT;
BEGIN
    current_user_id := auth.uid();
    current_user_email := auth.email();
    
    IF current_user_id IS NOT NULL THEN
        RAISE NOTICE 'Current user: % (%)', current_user_email, current_user_id;
        
        -- Ensure customer record exists
        IF NOT EXISTS (SELECT 1 FROM customers WHERE user_id = current_user_id) THEN
            INSERT INTO customers (user_id, email, created_at, updated_at)
            VALUES (current_user_id, current_user_email, NOW(), NOW());
            RAISE NOTICE 'Customer record created for %', current_user_email;
        END IF;
        
        -- Ensure owner access exists
        IF NOT EXISTS (SELECT 1 FROM owner_config WHERE owner_user_id = current_user_id) THEN
            INSERT INTO owner_config (owner_user_id, created_at, updated_at)
            VALUES (current_user_id, NOW(), NOW());
            RAISE NOTICE 'Owner access created for %', current_user_email;
        END IF;
        
    ELSE
        RAISE NOTICE 'No user logged in - please log in first';
    END IF;
END $$;

SELECT 'User access setup completed' as status;

-- Step 4: Show verification results
SELECT 
    'Current user status' as check_type,
    auth.email() as user_email,
    (SELECT COUNT(*) FROM customers WHERE user_id = auth.uid()) as customer_exists,
    (SELECT COUNT(*) FROM owner_config WHERE owner_user_id = auth.uid()) as owner_access_exists;

-- Step 5: Show all tables and their row counts
SELECT 
    'Table data summary' as check_type,
    table_name,
    CASE 
        WHEN table_name = 'customers' THEN (SELECT COUNT(*) FROM customers)
        WHEN table_name = 'youtube_channels' THEN (SELECT COUNT(*) FROM youtube_channels)
        WHEN table_name = 'articles' THEN (SELECT COUNT(*) FROM articles)
        WHEN table_name = 'system_config' THEN (SELECT COUNT(*) FROM system_config)
        WHEN table_name = 'system_controls' THEN (SELECT COUNT(*) FROM system_controls)
        WHEN table_name = 'owner_config' THEN (SELECT COUNT(*) FROM owner_config)
        WHEN table_name = 'platform_api_keys' THEN (SELECT COUNT(*) FROM platform_api_keys)
        ELSE 0
    END as row_count
FROM (VALUES 
    ('customers'),
    ('youtube_channels'),
    ('articles'),
    ('system_config'),
    ('system_controls'),
    ('owner_config'),
    ('platform_api_keys')
) AS t(table_name);

-- Step 6: Test functions
SELECT 
    'Function test' as check_type,
    parse_duration_to_seconds('PT1H30M15S') as test_duration_seconds;

-- Step 7: Final status
SELECT 
    'SYSTEM STATUS' as check_type,
    CASE 
        WHEN (SELECT COUNT(*) FROM customers WHERE user_id = auth.uid()) > 0 
        AND (SELECT COUNT(*) FROM owner_config WHERE owner_user_id = auth.uid()) > 0
        AND (SELECT COUNT(*) FROM system_config) > 0
        THEN '✅ SYSTEM READY - You can now log in and use the application'
        ELSE '❌ SYSTEM INCOMPLETE - Some components are missing'
    END as status;
