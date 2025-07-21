-- Add missing is_active column to youtube_channels table
ALTER TABLE youtube_channels ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;

-- Update existing records to be active
UPDATE youtube_channels SET is_active = true WHERE is_active IS NULL;