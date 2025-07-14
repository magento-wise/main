-- Add correct fields to user_banner_settings table
ALTER TABLE user_banner_settings 
ADD COLUMN IF NOT EXISTS image_quality_level text DEFAULT 'standard' 
CHECK (image_quality_level IN ('basic', 'standard', 'moderate', 'premium', 'high'));

-- Add proper tracking fields to article_banners table
ALTER TABLE article_banners 
ADD COLUMN IF NOT EXISTS dalle_model_used text,
ADD COLUMN IF NOT EXISTS actual_image_size text,
ADD COLUMN IF NOT EXISTS generation_duration_ms integer;

-- Update existing records to reflect correct model usage
UPDATE article_banners 
SET dalle_model_used = 'dall-e-3', 
    actual_image_size = '1792x1024'
WHERE dalle_model_used IS NULL AND generation_status = 'completed';