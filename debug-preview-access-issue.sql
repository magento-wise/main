-- Debug script to understand preview access issues
-- This will help us see what previews exist and why access might be denied

-- 1. Check what previews exist in the database
SELECT 
  'All Previews' as check_type,
  COUNT(*) as total_previews,
  COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_previews,
  COUNT(CASE WHEN status = 'approved' THEN 1 END) as approved_previews,
  COUNT(CASE WHEN status = 'rejected' THEN 1 END) as rejected_previews
FROM article_previews;

-- 2. Show sample previews with their relationships
SELECT 
  ap.id as preview_id,
  ap.status,
  ap.user_id,
  ap.customer_id,
  ap.suggested_title,
  ap.created_at,
  c.email as customer_email,
  c.user_id as customer_user_id
FROM article_previews ap
LEFT JOIN customers c ON c.id = ap.customer_id
WHERE ap.status = 'pending'
ORDER BY ap.created_at DESC
LIMIT 5;

-- 3. Check current user context
SELECT 
  'Current Auth Context' as check_type,
  auth.uid() as current_user_id,
  auth.role() as current_role;

-- 4. Test the access logic manually
-- Replace 'YOUR_PREVIEW_ID_HERE' with an actual preview ID from step 2
WITH test_preview AS (
  SELECT 
    ap.id, 
    ap.status, 
    ap.user_id, 
    ap.customer_id,
    c.user_id as customer_user_id
  FROM article_previews ap
  LEFT JOIN customers c ON c.id = ap.customer_id
  WHERE ap.status = 'pending'
  LIMIT 1
)
SELECT 
  'Access Test' as check_type,
  tp.id as preview_id,
  tp.status,
  tp.user_id as preview_user_id,
  tp.customer_id as preview_customer_id,
  tp.customer_user_id,
  auth.uid() as current_user_id,
  CASE 
    WHEN tp.user_id = auth.uid() THEN '✅ Direct user match'
    WHEN tp.customer_id = auth.uid() THEN '✅ Direct customer match'
    WHEN tp.customer_user_id = auth.uid() THEN '✅ Customer relationship match'
    ELSE '❌ No access match'
  END as access_result
FROM test_preview tp;

-- 5. Check if there are any previews that should be accessible
SELECT 
  'Accessible Previews' as check_type,
  COUNT(*) as accessible_count
FROM article_previews ap
LEFT JOIN customers c ON c.id = ap.customer_id
WHERE ap.status = 'pending'
  AND (
    ap.user_id = auth.uid() 
    OR ap.customer_id = auth.uid() 
    OR c.user_id = auth.uid()
  );
