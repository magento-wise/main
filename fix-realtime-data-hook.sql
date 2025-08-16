-- Fix the realtime data hook issue
-- The hook is filtering by user_id but articles have customer_id

-- 1. Check current articles structure
SELECT 
  id,
  title,
  customer_id,
  user_id,
  workflow_stage,
  status,
  created_at
FROM articles 
WHERE workflow_stage = 'awaiting_final_approval'
ORDER BY created_at DESC
LIMIT 5;

-- 2. Check if articles have user_id field
SELECT 
  column_name,
  data_type
FROM information_schema.columns 
WHERE table_name = 'articles' 
  AND column_name IN ('user_id', 'customer_id');

-- 3. Update articles to have user_id (copy from customer_id if user_id is null)
UPDATE articles 
SET user_id = customer_id
WHERE user_id IS NULL 
  AND customer_id IS NOT NULL;

-- 4. Check the results
SELECT 
  id,
  title,
  customer_id,
  user_id,
  workflow_stage,
  status
FROM articles 
WHERE workflow_stage = 'awaiting_final_approval'
ORDER BY created_at DESC
LIMIT 5;

-- 5. Count articles that should now be visible
SELECT 
  COUNT(*) as total_articles,
  COUNT(CASE WHEN user_id IS NOT NULL THEN 1 END) as with_user_id,
  COUNT(CASE WHEN user_id IS NULL THEN 1 END) as without_user_id
FROM articles 
WHERE workflow_stage = 'awaiting_final_approval';
