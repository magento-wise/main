-- Fix article_banners table by adding missing user_id column
ALTER TABLE article_banners ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);

-- Update existing records to set user_id based on customer relationship
UPDATE article_banners 
SET user_id = c.user_id 
FROM customers c 
WHERE article_banners.customer_id = c.id 
AND article_banners.user_id IS NULL;