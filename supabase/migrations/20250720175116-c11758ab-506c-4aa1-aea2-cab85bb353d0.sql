-- Data Model Cleanup: Standardize Customer References
-- This migration removes duplicate user/customer tracking and standardizes on customer_id

-- 1. First, ensure all article_previews have corresponding customer_id data
-- Update any records that might be missing customer links
UPDATE article_previews 
SET user_id = (
  SELECT c.user_id 
  FROM customers c 
  WHERE c.user_id = article_previews.user_id
  LIMIT 1
)
WHERE user_id IS NOT NULL;

-- 2. Add customer_id column to article_previews if it doesn't exist
ALTER TABLE article_previews 
ADD COLUMN IF NOT EXISTS customer_id UUID REFERENCES customers(id) ON DELETE CASCADE;

-- 3. Populate customer_id in article_previews based on user_id
UPDATE article_previews 
SET customer_id = (
  SELECT c.id 
  FROM customers c 
  WHERE c.user_id = article_previews.user_id
  LIMIT 1
)
WHERE customer_id IS NULL AND user_id IS NOT NULL;

-- 4. Make customer_id NOT NULL in article_previews
ALTER TABLE article_previews 
ALTER COLUMN customer_id SET NOT NULL;

-- 5. Update RLS policies for article_previews to use customer_id consistently
DROP POLICY IF EXISTS "Users can view their own article previews" ON article_previews;
DROP POLICY IF EXISTS "Users can create their own article previews" ON article_previews;
DROP POLICY IF EXISTS "Users can update their own article previews" ON article_previews;
DROP POLICY IF EXISTS "Users can delete their own article previews" ON article_previews;

-- Create new policies using customer_id
CREATE POLICY "Users can view their own article previews" 
  ON article_previews 
  FOR SELECT 
  USING (customer_id IN (
    SELECT id FROM customers WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can create their own article previews" 
  ON article_previews 
  FOR INSERT 
  WITH CHECK (customer_id IN (
    SELECT id FROM customers WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can update their own article previews" 
  ON article_previews 
  FOR UPDATE 
  USING (customer_id IN (
    SELECT id FROM customers WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can delete their own article previews" 
  ON article_previews 
  FOR DELETE 
  USING (customer_id IN (
    SELECT id FROM customers WHERE user_id = auth.uid()
  ));

-- 6. Clean up article_banners - remove redundant user_id since we have customer_id
-- First ensure all records have customer_id populated
UPDATE article_banners 
SET customer_id = (
  SELECT c.id 
  FROM customers c 
  WHERE c.user_id = article_banners.user_id
  LIMIT 1
)
WHERE customer_id IS NULL AND user_id IS NOT NULL;

-- Update RLS policies for article_banners to use customer_id consistently
DROP POLICY IF EXISTS "Users can view their own article banners" ON article_banners;
DROP POLICY IF EXISTS "Users can insert their own article banners" ON article_banners;
DROP POLICY IF EXISTS "Users can update their own article banners" ON article_banners;
DROP POLICY IF EXISTS "Users can delete their own article banners" ON article_banners;

-- Create new policies using customer_id
CREATE POLICY "Users can view their own article banners" 
  ON article_banners 
  FOR SELECT 
  USING (customer_id IN (
    SELECT id FROM customers WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can insert their own article banners" 
  ON article_banners 
  FOR INSERT 
  WITH CHECK (customer_id IN (
    SELECT id FROM customers WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can update their own article banners" 
  ON article_banners 
  FOR UPDATE 
  USING (customer_id IN (
    SELECT id FROM customers WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can delete their own article banners" 
  ON article_banners 
  FOR DELETE 
  USING (customer_id IN (
    SELECT id FROM customers WHERE user_id = auth.uid()
  ));

-- 7. Now we can safely drop the redundant user_id column from article_banners
ALTER TABLE article_banners DROP COLUMN IF EXISTS user_id;

-- 8. Update function signatures that might be using the old user_id pattern
-- Update the create_preview_notification function to use customer_id
CREATE OR REPLACE FUNCTION public.create_preview_notification()
RETURNS TRIGGER AS $$
DECLARE
  customer_user_id UUID;
BEGIN
  -- Get the user_id for this customer_id
  SELECT user_id INTO customer_user_id 
  FROM customers 
  WHERE id = NEW.customer_id;
  
  -- Create notification
  INSERT INTO notifications (
    user_id,
    customer_id,
    type,
    title,
    message,
    data
  ) VALUES (
    customer_user_id,
    NEW.customer_id,
    'article_preview',
    'New Article Preview Ready',
    'A new article preview is ready for your review: ' || NEW.suggested_title,
    jsonb_build_object(
      'preview_id', NEW.id,
      'video_title', NEW.video_title,
      'channel_name', NEW.channel_name
    )
  );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 9. Create indexes for better performance with the new structure
CREATE INDEX IF NOT EXISTS idx_article_previews_customer_id ON article_previews(customer_id);
CREATE INDEX IF NOT EXISTS idx_article_banners_customer_id ON article_banners(customer_id);

-- 10. Add a comment documenting the standardized approach
COMMENT ON TABLE article_previews IS 'Article previews linked to customers. Use customer_id for all user associations.';
COMMENT ON TABLE article_banners IS 'Article banners linked to customers. Use customer_id for all user associations.';
COMMENT ON TABLE articles IS 'Articles linked to customers. Use customer_id for all user associations.';