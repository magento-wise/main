-- Create a function to sync existing banners to articles and trigger generation for missing ones
-- First, link any completed banners that aren't linked to their articles
UPDATE articles 
SET featured_image_url = (
  SELECT banner_url 
  FROM article_banners 
  WHERE article_banners.article_id = articles.id 
    AND generation_status = 'completed'
    AND banner_url IS NOT NULL
  LIMIT 1
)
WHERE workflow_stage = 'awaiting_banner_approval' 
  AND featured_image_url IS NULL 
  AND EXISTS (
    SELECT 1 
    FROM article_banners 
    WHERE article_banners.article_id = articles.id 
      AND generation_status = 'completed'
      AND banner_url IS NOT NULL
  );

-- Check articles that need banner generation (in awaiting_banner_approval but no banner)
-- These will need the auto-banner-generation function called for them