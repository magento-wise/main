-- Add missing columns if they don't exist for articles table
ALTER TABLE articles 
ADD COLUMN IF NOT EXISTS rejected_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS approved_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS source_video_id TEXT;

-- Add missing columns if they don't exist for article_previews table  
ALTER TABLE article_previews
ADD COLUMN IF NOT EXISTS rejected_at TIMESTAMP WITH TIME ZONE;