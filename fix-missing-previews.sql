-- Fix missing previews by ensuring backward compatibility
-- Run this in your Supabase SQL Editor

-- First, let's see what columns exist in article_previews
SELECT column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_name = 'article_previews' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Add the new columns if they don't exist (safe to run multiple times)
ALTER TABLE article_previews 
ADD COLUMN IF NOT EXISTS processed_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS article_id UUID REFERENCES articles(id);

-- Check how many previews we have
SELECT 
  COUNT(*) as total_previews,
  COUNT(processed_at) as with_processed_at,
  COUNT(article_id) as with_article_id
FROM article_previews;

-- Show recent previews to debug
SELECT 
  id,
  suggested_title,
  created_at,
  user_id,
  processed_at,
  article_id
FROM article_previews 
ORDER BY created_at DESC 
LIMIT 10;

SELECT 'Preview columns updated successfully!' as status;