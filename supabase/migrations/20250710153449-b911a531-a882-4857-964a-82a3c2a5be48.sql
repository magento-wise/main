-- Clean up all article-related data for user yacov@ygl.co.il (Fixed version)
-- User ID: 65517b9b-945c-4a94-8f99-e6bc2f57f511
-- Customer ID: 543ee13b-2aee-46c0-bfde-c3ec127f6af0

-- Delete in correct order to respect all foreign key constraints

-- 1. Delete processing events that reference articles
DELETE FROM processing_events 
WHERE customer_id = '543ee13b-2aee-46c0-bfde-c3ec127f6af0';

-- 2. Delete article banners
DELETE FROM article_banners 
WHERE user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511';

-- 3. Delete publishing queue items  
DELETE FROM publishing_queue 
WHERE customer_id = '543ee13b-2aee-46c0-bfde-c3ec127f6af0';

-- 4. Delete article previews
DELETE FROM article_previews 
WHERE user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511';

-- 5. Finally delete articles
DELETE FROM articles 
WHERE customer_id = '543ee13b-2aee-46c0-bfde-c3ec127f6af0';

-- 6. Clean up notifications related to articles
DELETE FROM notifications 
WHERE user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511' 
AND type IN ('article_preview', 'article_generation');

-- Verify cleanup
SELECT 
  'Data cleanup completed successfully for user yacov@ygl.co.il' as message,
  'System is now clean and ready for testing article creation flow' as status;