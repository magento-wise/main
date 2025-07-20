-- Add columns to track user customization of banner settings
ALTER TABLE user_banner_settings 
ADD COLUMN primary_color_custom boolean DEFAULT false,
ADD COLUMN secondary_color_custom boolean DEFAULT false,
ADD COLUMN accent_color_custom boolean DEFAULT false,
ADD COLUMN design_style_custom boolean DEFAULT false,
ADD COLUMN visual_mood_custom boolean DEFAULT false,
ADD COLUMN business_industry_custom boolean DEFAULT false;