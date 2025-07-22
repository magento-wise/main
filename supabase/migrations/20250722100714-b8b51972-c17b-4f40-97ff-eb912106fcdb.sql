-- Add youtube_premium to the supported API provider types
-- First, let's check the current enum definition
DO $$
BEGIN
    -- Add youtube_premium to the api_provider enum if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 
        FROM pg_enum 
        WHERE enumlabel = 'youtube_premium' 
        AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'api_provider')
    ) THEN
        ALTER TYPE api_provider ADD VALUE 'youtube_premium';
    END IF;
END$$;

-- Also add youtube_personal if it doesn't exist (since it appeared in rotation stats)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM pg_enum 
        WHERE enumlabel = 'youtube_personal' 
        AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'api_provider')
    ) THEN
        ALTER TYPE api_provider ADD VALUE 'youtube_personal';
    END IF;
END$$;