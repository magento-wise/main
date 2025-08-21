-- Debug why /pipe dashboard isn't showing data
-- Check the actual data structure and relationships

-- 1. Check what previews exist and their user/customer relationships
SELECT 
  id,
  user_id,
  customer_id,
  status,
  created_at,
  video_title
FROM article_previews 
ORDER BY created_at DESC 
LIMIT 10;

-- 2. Check what articles exist
SELECT 
  id,
  customer_id,
  title,
  status,
  workflow_stage,
  created_at
FROM articles 
ORDER BY created_at DESC 
LIMIT 10;

-- 3. Check the current user's data specifically
-- Replace with the actual user ID from your frontend
SELECT 
  'Current user ID from frontend' as info,
  '65517b9b-945c-4a94-8f99-e6bc2f57f511' as user_id;

-- 4. Check if this user has any previews
SELECT 
  id,
  user_id,
  customer_id,
  status,
  created_at,
  video_title
FROM article_previews 
WHERE user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511'
   OR customer_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511'
ORDER BY created_at DESC;

-- 5. Check if this user has any articles
SELECT 
  id,
  customer_id,
  title,
  status,
  workflow_stage,
  created_at
FROM articles 
WHERE customer_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511'
ORDER BY created_at DESC;

-- 6. Check customer relationship
SELECT 
  c.id as customer_id,
  c.user_id,
  c.email,
  COUNT(ap.id) as preview_count,
  COUNT(a.id) as article_count
FROM customers c
LEFT JOIN article_previews ap ON c.user_id = ap.user_id OR c.id = ap.customer_id
LEFT JOIN articles a ON c.id = a.customer_id
WHERE c.user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511'
GROUP BY c.id, c.user_id, c.email;
