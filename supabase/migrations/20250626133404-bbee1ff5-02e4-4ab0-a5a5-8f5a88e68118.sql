
-- Delete in the correct order to avoid foreign key constraint violations

-- First delete article banners
DELETE FROM article_banners 
WHERE user_id IN (
  SELECT id FROM customers WHERE email = 'yacov@ygl.co.il'
);

-- Then delete processing events that reference articles
DELETE FROM processing_events 
WHERE user_id IN (
  SELECT id FROM customers WHERE email = 'yacov@ygl.co.il'
);

-- Then delete article previews
DELETE FROM article_previews 
WHERE user_id IN (
  SELECT id FROM customers WHERE email = 'yacov@ygl.co.il'
);

-- Finally delete articles
DELETE FROM articles 
WHERE user_id IN (
  SELECT id FROM customers WHERE email = 'yacov@ygl.co.il'
);
