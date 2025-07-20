-- Fix data conflicts and duplications
-- Step 1: Add customer_id to article_previews if not exists
ALTER TABLE article_previews 
ADD COLUMN IF NOT EXISTS customer_id UUID;

-- Step 2: Populate customer_id in article_previews using user_id
UPDATE article_previews 
SET customer_id = (
  SELECT c.id 
  FROM customers c 
  WHERE c.user_id = article_previews.user_id
)
WHERE customer_id IS NULL;

-- Step 3: Make customer_id NOT NULL after population
ALTER TABLE article_previews 
ALTER COLUMN customer_id SET NOT NULL;

-- Step 4: Add foreign key constraint
ALTER TABLE article_previews 
ADD CONSTRAINT article_previews_customer_id_fkey 
FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE;

-- Step 5: Update RLS policies for article_previews to use customer_id
DROP POLICY IF EXISTS "Users can create their own article previews" ON article_previews;
DROP POLICY IF EXISTS "Users can view their own article previews" ON article_previews;
DROP POLICY IF EXISTS "Users can update their own article previews" ON article_previews;
DROP POLICY IF EXISTS "Users can delete their own article previews" ON article_previews;

CREATE POLICY "Users can create their own article previews" 
ON article_previews FOR INSERT 
WITH CHECK (customer_id IN (
  SELECT id FROM customers WHERE user_id = auth.uid()
));

CREATE POLICY "Users can view their own article previews" 
ON article_previews FOR SELECT 
USING (customer_id IN (
  SELECT id FROM customers WHERE user_id = auth.uid()
));

CREATE POLICY "Users can update their own article previews" 
ON article_previews FOR UPDATE 
USING (customer_id IN (
  SELECT id FROM customers WHERE user_id = auth.uid()
));

CREATE POLICY "Users can delete their own article previews" 
ON article_previews FOR DELETE 
USING (customer_id IN (
  SELECT id FROM customers WHERE user_id = auth.uid()
));

-- Step 6: Remove redundant user_id from article_banners (keep customer_id as primary)
-- First update RLS policies for article_banners to use customer_id only
DROP POLICY IF EXISTS "Users can view their own article banners" ON article_banners;
DROP POLICY IF EXISTS "Users can insert their own article banners" ON article_banners;
DROP POLICY IF EXISTS "Users can update their own article banners" ON article_banners;
DROP POLICY IF EXISTS "Users can delete their own article banners" ON article_banners;

CREATE POLICY "Users can view their own article banners" 
ON article_banners FOR SELECT 
USING (customer_id IN (
  SELECT id FROM customers WHERE user_id = auth.uid()
));

CREATE POLICY "Users can insert their own article banners" 
ON article_banners FOR INSERT 
WITH CHECK (customer_id IN (
  SELECT id FROM customers WHERE user_id = auth.uid()
));

CREATE POLICY "Users can update their own article banners" 
ON article_banners FOR UPDATE 
USING (customer_id IN (
  SELECT id FROM customers WHERE user_id = auth.uid()
));

CREATE POLICY "Users can delete their own article banners" 
ON article_banners FOR DELETE 
USING (customer_id IN (
  SELECT id FROM customers WHERE user_id = auth.uid()
));

-- Step 7: Update create_preview_notification function to use customer_id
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

-- Step 8: Remove user_id column from article_banners (after ensuring customer_id is populated)
-- First populate any missing customer_id values in article_banners
UPDATE article_banners 
SET customer_id = (
  SELECT c.id 
  FROM customers c 
  WHERE c.user_id = article_banners.user_id
)
WHERE customer_id IS NULL AND user_id IS NOT NULL;

-- Now drop the user_id column from article_banners
ALTER TABLE article_banners DROP COLUMN IF EXISTS user_id;

-- Step 9: Clean up any orphaned records
DELETE FROM article_previews WHERE customer_id IS NULL;
DELETE FROM article_banners WHERE customer_id IS NULL;