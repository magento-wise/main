-- Fix banner storage duplication
-- Make article_banners the single source of truth for banner data

-- Step 1: Add banner_id column to articles table
ALTER TABLE articles ADD COLUMN IF NOT EXISTS banner_id UUID;

-- Step 2: Create relationship between articles and article_banners
-- First, update existing articles to link to their banners based on article_id
UPDATE articles 
SET banner_id = (
  SELECT ab.id 
  FROM article_banners ab 
  WHERE ab.article_id = articles.id 
  AND ab.generation_status = 'completed'
  ORDER BY ab.created_at DESC 
  LIMIT 1
)
WHERE banner_id IS NULL;

-- Step 3: Add foreign key constraint
ALTER TABLE articles 
ADD CONSTRAINT articles_banner_id_fkey 
FOREIGN KEY (banner_id) REFERENCES article_banners(id) ON DELETE SET NULL;

-- Step 4: Create a view or function to get the featured image URL from banners
CREATE OR REPLACE FUNCTION public.get_article_featured_image(article_uuid UUID)
RETURNS TEXT AS $$
DECLARE
  banner_url_result TEXT;
BEGIN
  SELECT ab.banner_url INTO banner_url_result
  FROM article_banners ab
  WHERE ab.id = (
    SELECT a.banner_id 
    FROM articles a 
    WHERE a.id = article_uuid
  )
  AND ab.generation_status = 'completed';
  
  RETURN banner_url_result;
END;
$$ LANGUAGE plpgsql STABLE;

-- Step 5: Update existing featured_image_url to match banner data
UPDATE articles 
SET featured_image_url = (
  SELECT ab.banner_url 
  FROM article_banners ab 
  WHERE ab.id = articles.banner_id
)
WHERE banner_id IS NOT NULL;

-- Step 6: Create trigger to automatically update featured_image_url when banner is updated
CREATE OR REPLACE FUNCTION public.sync_article_featured_image()
RETURNS TRIGGER AS $$
BEGIN
  -- When a banner is completed, update the article's featured_image_url
  IF NEW.generation_status = 'completed' AND NEW.banner_url IS NOT NULL THEN
    UPDATE articles 
    SET featured_image_url = NEW.banner_url,
        banner_id = NEW.id
    WHERE id = NEW.article_id;
  END IF;
  
  -- When a banner URL is updated, sync with article
  IF OLD.banner_url IS DISTINCT FROM NEW.banner_url AND NEW.generation_status = 'completed' THEN
    UPDATE articles 
    SET featured_image_url = NEW.banner_url
    WHERE banner_id = NEW.id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Step 7: Create trigger on article_banners
CREATE TRIGGER sync_article_featured_image_trigger
    AFTER INSERT OR UPDATE ON article_banners
    FOR EACH ROW
    EXECUTE FUNCTION sync_article_featured_image();

-- Step 8: Add status tracking to prevent inconsistencies
ALTER TABLE article_banners 
ADD COLUMN IF NOT EXISTS is_featured BOOLEAN DEFAULT FALSE;

-- Step 9: Mark current featured banners
UPDATE article_banners 
SET is_featured = TRUE
WHERE id IN (
  SELECT DISTINCT banner_id 
  FROM articles 
  WHERE banner_id IS NOT NULL
);

-- Step 10: Create function to set featured banner
CREATE OR REPLACE FUNCTION public.set_featured_banner(article_uuid UUID, banner_uuid UUID)
RETURNS BOOLEAN AS $$
DECLARE
  banner_exists BOOLEAN;
BEGIN
  -- Check if banner exists and belongs to the article
  SELECT EXISTS (
    SELECT 1 FROM article_banners 
    WHERE id = banner_uuid 
    AND article_id = article_uuid
    AND generation_status = 'completed'
  ) INTO banner_exists;
  
  IF NOT banner_exists THEN
    RETURN FALSE;
  END IF;
  
  -- Unmark all other banners for this article
  UPDATE article_banners 
  SET is_featured = FALSE 
  WHERE article_id = article_uuid;
  
  -- Mark the selected banner as featured
  UPDATE article_banners 
  SET is_featured = TRUE 
  WHERE id = banner_uuid;
  
  -- Update the article reference and featured_image_url
  UPDATE articles 
  SET 
    banner_id = banner_uuid,
    featured_image_url = (
      SELECT banner_url 
      FROM article_banners 
      WHERE id = banner_uuid
    )
  WHERE id = article_uuid;
  
  RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

-- Step 11: Create index for performance
CREATE INDEX IF NOT EXISTS idx_article_banners_article_id_status ON article_banners(article_id, generation_status);
CREATE INDEX IF NOT EXISTS idx_article_banners_is_featured ON article_banners(is_featured) WHERE is_featured = TRUE;

-- Step 12: Add comments for documentation
COMMENT ON COLUMN articles.banner_id IS 'Reference to the featured banner in article_banners table';
COMMENT ON COLUMN articles.featured_image_url IS 'Derived from article_banners.banner_url - kept for performance';
COMMENT ON COLUMN article_banners.is_featured IS 'Indicates if this banner is the featured one for the article';
COMMENT ON FUNCTION set_featured_banner IS 'Sets which banner should be featured for an article';
COMMENT ON FUNCTION get_article_featured_image IS 'Gets the featured image URL for an article from banners table';