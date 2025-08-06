-- STEP 3: Final cleanup and verification

-- Ensure article_previews has video_uuid column removed if it exists
ALTER TABLE article_previews DROP COLUMN IF EXISTS video_uuid;

-- Make sure youtube_channels structure is correct for your app
-- Check if it has user_id instead of user_id and fix it
DO $$
BEGIN
    -- If youtube_channels has user_id, we need to migrate to user_id
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'youtube_channels' 
               AND column_name = 'user_id' 
               AND table_schema = 'public') THEN
        
        -- Add user_id column if it doesn't exist
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                       WHERE table_name = 'youtube_channels' 
                       AND column_name = 'user_id' 
                       AND table_schema = 'public') THEN
            ALTER TABLE youtube_channels ADD COLUMN user_id UUID;
        END IF;
        
        -- Migrate data from user_id to user_id
        UPDATE youtube_channels 
        SET user_id = c.id
        FROM customers c 
        WHERE youtube_channels.user_id = c.user_id
        AND youtube_channels.user_id IS NULL;
        
        -- Add foreign key constraint
        ALTER TABLE youtube_channels 
        ADD CONSTRAINT fk_youtube_channels_customer 
        FOREIGN KEY (user_id) REFERENCES customers(id);
        
        -- Drop user_id column
        ALTER TABLE youtube_channels DROP COLUMN user_id;
    END IF;
END
$$;

-- Remove any triggers that were added for the new tables
DROP TRIGGER IF EXISTS update_videos_updated_at ON videos;
DROP TRIGGER IF EXISTS update_service_usage_updated_at ON service_usage;
DROP TRIGGER IF EXISTS update_user_wp_credentials_updated_at ON user_wp_credentials;