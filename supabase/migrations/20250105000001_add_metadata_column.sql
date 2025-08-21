-- Add metadata column to youtube_channels table
-- This migration adds the metadata column needed for storing historical processing information

-- Add metadata column as JSONB for flexible data storage
ALTER TABLE youtube_channels 
ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}';

-- Create index for efficient metadata queries
CREATE INDEX IF NOT EXISTS idx_youtube_channels_metadata 
ON youtube_channels USING GIN (metadata);

-- Add comment explaining the metadata column
COMMENT ON COLUMN youtube_channels.metadata IS 'JSONB column for storing flexible metadata including historical processing status';

-- Update existing channels to have empty metadata object
UPDATE youtube_channels 
SET metadata = '{}'::jsonb 
WHERE metadata IS NULL; 