-- Debug script to check preview statuses
-- This will help us understand what status the previews actually have

-- 1. Check all preview statuses
SELECT 
  'All Preview Statuses' as check_type,
  status,
  COUNT(*) as count
FROM article_previews
GROUP BY status
ORDER BY count DESC;

-- 2. Show recent previews with their status
SELECT 
  'Recent Previews' as check_type,
  id as preview_id,
  status,
  user_id,
  customer_id,
  suggested_title,
  created_at,
  approved_at
FROM article_previews
ORDER BY created_at DESC
LIMIT 10;

-- 3. Check if there are any previews that should be approvable
SELECT 
  'Approvable Previews' as check_type,
  COUNT(*) as total_approvable
FROM article_previews
WHERE status = 'pending';

-- 4. Show previews that are not in pending status but might be approvable
SELECT 
  'Non-Pending Previews' as check_type,
  id as preview_id,
  status,
  user_id,
  customer_id,
  suggested_title,
  created_at,
  approved_at,
  generation_article_id
FROM article_previews
WHERE status != 'pending'
ORDER BY created_at DESC
LIMIT 5;

-- 5. Check if there are any previews that were already approved
SELECT 
  'Already Approved Previews' as check_type,
  COUNT(*) as already_approved_count
FROM article_previews
WHERE status = 'approved';

-- 6. Check if there are any previews that were rejected
SELECT 
  'Rejected Previews' as check_type,
  COUNT(*) as rejected_count
FROM article_previews
WHERE status = 'rejected';
