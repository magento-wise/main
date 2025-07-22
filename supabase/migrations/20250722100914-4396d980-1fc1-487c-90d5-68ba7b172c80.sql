-- Add the new YouTube provider variations to the api_provider_type enum
ALTER TYPE api_provider_type ADD VALUE 'youtube_premium';
ALTER TYPE api_provider_type ADD VALUE 'youtube_personal';  
ALTER TYPE api_provider_type ADD VALUE 'youtube_business';

-- Update the external_api_keys provider column to use the enum if it doesn't already
-- This ensures consistent provider type validation across the system
DO $$
BEGIN
    -- Check if external_api_keys.provider column uses the enum
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'external_api_keys' 
        AND column_name = 'provider' 
        AND udt_name = 'api_provider_type'
    ) THEN
        -- If not using enum, alter the column to use the enum
        ALTER TABLE external_api_keys 
        ALTER COLUMN provider TYPE api_provider_type 
        USING provider::api_provider_type;
    END IF;
END$$;