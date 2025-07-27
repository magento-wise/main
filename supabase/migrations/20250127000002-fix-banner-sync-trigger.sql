-- Fix banner sync trigger to ensure featured_image_url is properly updated
-- This migration ensures that when a banner is generated, the article's featured_image_url is immediately updated

-- Step 1: Drop existing trigger if it exists
DROP TRIGGER IF EXISTS sync_article_featured_image_trigger ON article_banners;

-- Step 2: Update the sync function to be more robust
CREATE OR REPLACE FUNCTION public.sync_article_featured_image()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
  -- When a banner is completed, update the article's featured_image_url
  IF NEW.generation_status = 'completed' AND NEW.banner_url IS NOT NULL THEN
    UPDATE articles 
    SET 
      featured_image_url = NEW.banner_url,
      banner_id = NEW.id
    WHERE id = NEW.article_id;
    
    -- Log successful sync
    RAISE NOTICE 'Banner sync completed for article %: featured_image_url = %', NEW.article_id, NEW.banner_url;
  END IF;
  
  -- When a banner URL is updated, sync with article
  IF OLD.banner_url IS DISTINCT FROM NEW.banner_url AND NEW.generation_status = 'completed' THEN
    UPDATE articles 
    SET featured_image_url = NEW.banner_url
    WHERE banner_id = NEW.id;
    
    -- Log successful URL update
    RAISE NOTICE 'Banner URL updated for article %: new_url = %', NEW.article_id, NEW.banner_url;
  END IF;
  
  RETURN NEW;
END;
$function$;

-- Step 3: Create the trigger
CREATE TRIGGER sync_article_featured_image_trigger
    AFTER INSERT OR UPDATE ON article_banners
    FOR EACH ROW
    EXECUTE FUNCTION sync_article_featured_image();

-- Step 4: Fix any existing articles that have banners but missing featured_image_url
UPDATE articles 
SET featured_image_url = (
  SELECT ab.banner_url 
  FROM article_banners ab 
  WHERE ab.article_id = articles.id 
  AND ab.generation_status = 'completed'
  AND ab.banner_url IS NOT NULL
  ORDER BY ab.created_at DESC 
  LIMIT 1
)
WHERE featured_image_url IS NULL 
AND EXISTS (
  SELECT 1 
  FROM article_banners ab 
  WHERE ab.article_id = articles.id 
  AND ab.generation_status = 'completed'
  AND ab.banner_url IS NOT NULL
);

-- Step 5: Update banner_id for articles that have featured_image_url but missing banner_id
UPDATE articles 
SET banner_id = (
  SELECT ab.id 
  FROM article_banners ab 
  WHERE ab.article_id = articles.id 
  AND ab.generation_status = 'completed'
  AND ab.banner_url = articles.featured_image_url
  ORDER BY ab.created_at DESC 
  LIMIT 1
)
WHERE banner_id IS NULL 
AND featured_image_url IS NOT NULL
AND EXISTS (
  SELECT 1 
  FROM article_banners ab 
  WHERE ab.article_id = articles.id 
  AND ab.generation_status = 'completed'
  AND ab.banner_url = articles.featured_image_url
);

-- Step 6: Mark featured banners
UPDATE article_banners 
SET is_featured = TRUE
WHERE id IN (
  SELECT DISTINCT banner_id 
  FROM articles 
  WHERE banner_id IS NOT NULL
);

-- Step 7: Log the migration
INSERT INTO public.system_migrations (
  migration_name,
  migration_type,
  description,
  applied_at,
  status
) VALUES (
  'fix_banner_sync_trigger',
  'data_fix',
  'Fixed banner sync trigger to ensure featured_image_url is properly updated when banners are generated',
  NOW(),
  'completed'
); 