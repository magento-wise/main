-- Add missing last_error column to youtube_api_keys table
ALTER TABLE youtube_api_keys ADD COLUMN IF NOT EXISTS last_error TEXT;