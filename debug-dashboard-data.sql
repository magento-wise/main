-- Debug what the dashboard should be seeing for awaiting_final_approval

-- 1. Check all articles in awaiting_final_approval
SELECT 
  id,
  title,
  workflow_stage,
  status,
  customer_id,
  content IS NOT NULL as has_content,
  LENGTH(content) as content_length,
  final_approval_at IS NOT NULL as has_final_approval,
  created_at
FROM articles 
WHERE workflow_stage = 'awaiting_final_approval'
ORDER BY created_at DESC
LIMIT 10;

-- 2. Check the exact filter conditions from the dashboard code
-- The dashboard filters for: (a.workflow_stage === 'awaiting_final_approval' || a.workflow_stage === 'awaiting_banner_approval') && a.status !== 'rejected'
SELECT 
  id,
  title,
  workflow_stage,
  status,
  CASE 
    WHEN (workflow_stage = 'awaiting_final_approval' OR workflow_stage = 'awaiting_banner_approval') AND status != 'rejected' THEN 'SHOULD_SHOW'
    ELSE 'FILTERED_OUT'
  END as dashboard_visibility
FROM articles 
WHERE workflow_stage = 'awaiting_final_approval'
ORDER BY created_at DESC
LIMIT 10;

-- 3. Check if there are any articles that should show but don't
SELECT 
  COUNT(*) as total_awaiting_final_approval,
  COUNT(CASE WHEN status != 'rejected' THEN 1 END) as should_show_in_dashboard,
  COUNT(CASE WHEN status = 'rejected' THEN 1 END) as filtered_out_by_status
FROM articles 
WHERE workflow_stage = 'awaiting_final_approval';

-- 4. Check if articles have the right customer_id for the current user
-- (This might be the issue - articles might not be associated with the right user)
SELECT 
  customer_id,
  COUNT(*) as article_count
FROM articles 
WHERE workflow_stage = 'awaiting_final_approval'
  AND status != 'rejected'
GROUP BY customer_id
ORDER BY article_count DESC;

-- 5. Check if the current user has access to these customer_ids
-- Replace 'YOUR_USER_ID' with the actual user ID
SELECT 
  c.id as customer_id,
  c.user_id,
  c.full_name,
  COUNT(a.id) as article_count
FROM customers c
LEFT JOIN articles a ON a.customer_id = c.id 
  AND a.workflow_stage = 'awaiting_final_approval' 
  AND a.status != 'rejected'
GROUP BY c.id, c.user_id, c.full_name
HAVING COUNT(a.id) > 0
ORDER BY article_count DESC;
