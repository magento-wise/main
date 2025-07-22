-- Migrate active YouTube API keys from user_api_keys to platform_api_keys
-- This fixes the issue where UnifiedAPIService can't find YouTube keys

DO $$ 
DECLARE 
    key_record RECORD;
    migration_count INTEGER := 0;
BEGIN
    -- Migrate active YouTube keys from user_api_keys to platform_api_keys
    FOR key_record IN 
        SELECT 
            api_provider,
            api_key,
            api_name,
            is_active,
            daily_limit,
            COALESCE(status, 'active') as status,
            created_at
        FROM user_api_keys 
        WHERE api_provider IN ('youtube', 'youtube_premium', 'youtube_personal', 'youtube_business', 'youtube_backup') 
        AND is_active = true
    LOOP
        -- Check if this key already exists in platform_api_keys
        IF NOT EXISTS (
            SELECT 1 FROM platform_api_keys 
            WHERE provider = key_record.api_provider 
            AND api_key = key_record.api_key
        ) THEN
            -- Insert the key into platform_api_keys
            INSERT INTO platform_api_keys (
                provider,
                api_key,
                status,
                daily_quota_used,
                daily_quota_limit,
                error_count,
                last_used_at,
                priority,
                notes,
                source_module,
                is_fallback,
                created_at,
                updated_at
            ) VALUES (
                key_record.api_provider,
                key_record.api_key,
                CASE 
                    WHEN key_record.status = 'active' THEN 'active'
                    ELSE 'disabled'
                END,
                0, -- Start with 0 daily usage
                COALESCE(key_record.daily_limit, 10000), -- Default to 10k if not set
                0, -- Start with 0 errors
                NULL, -- No last used time yet
                5, -- Default priority
                COALESCE('Migrated from user_api_keys: ' || key_record.api_name, 'Migrated YouTube API key'),
                'Migration from user_api_keys',
                false, -- Not a fallback key
                key_record.created_at,
                now()
            );
            
            migration_count := migration_count + 1;
            
            RAISE NOTICE 'Migrated YouTube key: % (provider: %)', key_record.api_name, key_record.api_provider;
        ELSE
            RAISE NOTICE 'Key already exists in platform_api_keys: % (provider: %)', key_record.api_name, key_record.api_provider;
        END IF;
    END LOOP;
    
    RAISE NOTICE 'Migration completed! Migrated % active YouTube keys from user_api_keys to platform_api_keys', migration_count;
    
    -- Also migrate any active keys from the old youtube_api_keys table if they exist
    migration_count := 0;
    FOR key_record IN 
        SELECT 
            'youtube' as api_provider,
            api_key,
            'Migrated YouTube Key' as api_name,
            is_active,
            daily_quota_limit as daily_limit, -- Use correct column name
            'active' as status, -- Set default status since column doesn't exist
            created_at
        FROM youtube_api_keys 
        WHERE is_active = true
    LOOP
        -- Check if this key already exists in platform_api_keys  
        IF NOT EXISTS (
            SELECT 1 FROM platform_api_keys 
            WHERE provider = 'youtube' 
            AND api_key = key_record.api_key
        ) THEN
            -- Insert the key into platform_api_keys
            INSERT INTO platform_api_keys (
                provider,
                api_key,
                status,
                daily_quota_used,
                daily_quota_limit,
                error_count,
                last_used_at,
                priority,
                notes,
                source_module,
                is_fallback,
                created_at,
                updated_at
            ) VALUES (
                'youtube',
                key_record.api_key,
                'active',
                0,
                COALESCE(key_record.daily_limit, 10000),
                0,
                NULL,
                5,
                'Migrated from legacy youtube_api_keys table',
                'Migration from youtube_api_keys',
                true, -- Mark as fallback since it's from legacy table
                key_record.created_at,
                now()
            );
            
            migration_count := migration_count + 1;
            
            RAISE NOTICE 'Migrated legacy YouTube key from youtube_api_keys table';
        END IF;
    END LOOP;
    
    RAISE NOTICE 'Legacy migration completed! Migrated % keys from youtube_api_keys to platform_api_keys', migration_count;
END $$;