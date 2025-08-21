-- Add YouTube API Keys to platform_api_keys table
-- This migration adds the necessary YouTube API keys for the system to function

-- First, let's check if we have any existing keys
DO $$
DECLARE
    existing_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO existing_count 
    FROM platform_api_keys 
    WHERE provider = 'youtube';
    
    RAISE NOTICE 'Current YouTube API keys in platform_api_keys: %', existing_count;
END $$;

-- Add YouTube API keys to platform_api_keys table
-- Note: Replace these placeholder keys with actual YouTube API keys
INSERT INTO platform_api_keys (
    provider,
    api_key,
    status,
    daily_quota_limit,
    daily_quota_used,
    error_count,
    priority,
    source_module,
    notes,
    created_at,
    updated_at
) VALUES 
    (
        'youtube',
        'AIzaSyAveV_rGNa6u1bNQzfuRmVHb8WWZg5rU2c', -- Replace with actual key
        'active',
        10000,
        0,
        0,
        1,
        'system_migration',
        'Primary YouTube API key for content generation',
        NOW(),
        NOW()
    ),
    (
        'youtube',
        'AIzaSyAOz5FbeRkqoiHYGyF5FOPy41yXLDoKTyc', -- Replace with actual key
        'active',
        10000,
        0,
        0,
        2,
        'system_migration',
        'Secondary YouTube API key for backup',
        NOW(),
        NOW()
    ),
    (
        'youtube',
        'AIzaSyB8JqXqXqXqXqXqXqXqXqXqXqXqXqXqXqX', -- Replace with actual key
        'active',
        10000,
        0,
        0,
        3,
        'system_migration',
        'Tertiary YouTube API key for rotation',
        NOW(),
        NOW()
    )
ON CONFLICT (api_key) DO UPDATE SET
    status = 'active',
    daily_quota_used = 0,
    error_count = 0,
    updated_at = NOW();

-- Also ensure we have keys in the legacy youtube_api_keys table for backward compatibility
INSERT INTO youtube_api_keys (
    api_key,
    is_active,
    daily_quota_limit,
    daily_quota_used,
    error_count,
    last_used_at,
    created_at,
    updated_at
) VALUES 
    (
        'AIzaSyAveV_rGNa6u1bNQzfuRmVHb8WWZg5rU2c', -- Replace with actual key
        true,
        10000,
        0,
        0,
        NOW(),
        NOW(),
        NOW()
    ),
    (
        'AIzaSyAOz5FbeRkqoiHYGyF5FOPy41yXLDoKTyc', -- Replace with actual key
        true,
        10000,
        0,
        0,
        NOW(),
        NOW(),
        NOW()
    )
ON CONFLICT (api_key) DO UPDATE SET
    is_active = true,
    daily_quota_used = 0,
    error_count = 0,
    updated_at = NOW();

-- Verify the migration
DO $$
DECLARE
    platform_count INTEGER;
    youtube_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO platform_count 
    FROM platform_api_keys 
    WHERE provider = 'youtube' AND status = 'active';
    
    SELECT COUNT(*) INTO youtube_count 
    FROM youtube_api_keys 
    WHERE is_active = true;
    
    RAISE NOTICE 'Migration completed successfully:';
    RAISE NOTICE '- Active YouTube keys in platform_api_keys: %', platform_count;
    RAISE NOTICE '- Active YouTube keys in youtube_api_keys: %', youtube_count;
    
    IF platform_count = 0 THEN
        RAISE EXCEPTION 'No YouTube API keys were added to platform_api_keys table';
    END IF;
END $$; 