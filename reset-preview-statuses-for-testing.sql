-- Reset preview statuses for testing
-- This will help us test the approval functionality

-- 1. Show what we're about to reset
SELECT 
  'Previews to Reset' as check_type,
  id as preview_id,
  status as current_status,
  suggested_title,
  created_at
FROM article_previews
WHERE status IN ('approved', 'rejected')
ORDER BY created_at DESC
LIMIT 5;

-- 2. Reset approved/rejected previews back to pending for testing
UPDATE article_previews 
SET 
  status = 'pending',
  approved_at = NULL,
  generation_article_id = NULL
WHERE status IN ('approved', 'rejected');

-- 3. Show the result
SELECT 
  'Reset Result' as check_type,
  status,
  COUNT(*) as count
FROM article_previews
GROUP BY status
ORDER BY count DESC;

-- 4. Show some previews that are now pending
SELECT 
  'Now Pending Previews' as check_type,
  id as preview_id,
  status,
  suggested_title,
  created_at
FROM article_previews
WHERE status = 'pending'
ORDER BY created_at DESC
LIMIT 5;
