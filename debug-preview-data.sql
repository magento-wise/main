-- Debug preview data structure and access issues
-- Check what previews exist and their user/customer relationships

-- 1. Check all previews in the system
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

-- 2. Check current user's previews specifically
-- Replace 'YOUR_USER_ID' with the actual user ID from the frontend
SELECT 
  id,
  user_id,
  customer_id,
  status,
  created_at,
  video_title
FROM article_previews 
WHERE user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511'  -- Replace with actual user ID
ORDER BY created_at DESC;

-- 3. Check customer relationship
SELECT 
  c.id as customer_id,
  c.user_id,
  c.email,
  ap.id as preview_id,
  ap.status
FROM customers c
LEFT JOIN article_previews ap ON c.user_id = ap.user_id
WHERE c.user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511'  -- Replace with actual user ID
ORDER BY ap.created_at DESC;

-- 4. Check if there are any previews with customer_id instead of user_id
SELECT 
  id,
  user_id,
  customer_id,
  status,
  created_at
FROM article_previews 
WHERE customer_id IS NOT NULL
ORDER BY created_at DESC 
LIMIT 5;
