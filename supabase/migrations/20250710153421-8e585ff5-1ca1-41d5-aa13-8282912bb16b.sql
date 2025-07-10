-- Clean up all article-related data for user yacov@ygl.co.il
-- User ID: 65517b9b-945c-4a94-8f99-e6bc2f57f511
-- Customer ID: 543ee13b-2aee-46c0-bfde-c3ec127f6af0

-- Delete in order to respect foreign key constraints

-- 1. Delete article banners first
DELETE FROM article_banners 
WHERE user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511';

-- 2. Delete publishing queue items
DELETE FROM publishing_queue 
WHERE customer_id = '543ee13b-2aee-46c0-bfde-c3ec127f6af0';

-- 3. Delete article previews
DELETE FROM article_previews 
WHERE user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511';

-- 4. Delete articles last
DELETE FROM articles 
WHERE customer_id = '543ee13b-2aee-46c0-bfde-c3ec127f6af0';

-- Optional: Also clean up any notifications related to articles for this user
DELETE FROM notifications 
WHERE user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511' 
AND type IN ('article_preview', 'article_generation');

-- Show what was deleted
SELECT 
  'Data cleanup completed for user yacov@ygl.co.il' as message,
  'Ready for fresh article creation testing' as status;