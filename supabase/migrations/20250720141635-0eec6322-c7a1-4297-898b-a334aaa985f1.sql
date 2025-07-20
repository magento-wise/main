-- CRITICAL FIX: Link existing articles to their previews
-- This repairs the broken foreign key relationships

-- First, let's update existing article_previews to link to their corresponding articles
UPDATE article_previews 
SET generation_article_id = (
  SELECT a.id 
  FROM articles a 
  WHERE a.video_id = article_previews.video_id 
  AND a.customer_id IN (
    SELECT c.id FROM customers c WHERE c.user_id = article_previews.user_id
  )
  LIMIT 1
)
WHERE generation_article_id IS NULL 
AND EXISTS (
  SELECT 1 FROM articles a 
  WHERE a.video_id = article_previews.video_id 
  AND a.customer_id IN (
    SELECT c.id FROM customers c WHERE c.user_id = article_previews.user_id
  )
);

-- Second, update the status of previews that now have linked articles
UPDATE article_previews 
SET status = 'approved',
    approved_at = NOW(),
    moved_to_generation_at = NOW()
WHERE generation_article_id IS NOT NULL 
AND status = 'pending';

-- Create a function to ensure future links are maintained (fixed LIMIT syntax)
CREATE OR REPLACE FUNCTION ensure_preview_article_link()
RETURNS TRIGGER AS $$
DECLARE
  preview_user_id UUID;
BEGIN
  -- When an article is created, try to link it to an existing pending preview
  IF NEW.workflow_stage = 'queued_for_generation' AND OLD.id IS NULL THEN
    -- Get the user_id for this customer
    SELECT user_id INTO preview_user_id FROM customers WHERE id = NEW.customer_id;
    
    -- Update the first matching preview to link to this article
    UPDATE article_previews 
    SET generation_article_id = NEW.id,
        status = 'approved',
        approved_at = NOW(),
        moved_to_generation_at = NOW()
    WHERE id IN (
      SELECT id FROM article_previews 
      WHERE video_id = NEW.video_id 
      AND user_id = preview_user_id
      AND generation_article_id IS NULL
      AND status = 'pending'
      LIMIT 1
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to maintain links
DROP TRIGGER IF EXISTS ensure_preview_article_link_trigger ON articles;
CREATE TRIGGER ensure_preview_article_link_trigger
  AFTER INSERT ON articles
  FOR EACH ROW
  EXECUTE FUNCTION ensure_preview_article_link();