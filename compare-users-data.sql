-- Compare data between yacov@ygl.co.il and miron@it-gutu.co.il

-- 1. Check both users' basic info
SELECT 
  'yacov@ygl.co.il' as email,
  u.id as user_id,
  c.id as customer_id,
  c.full_name
FROM auth.users u
LEFT JOIN customers c ON c.user_id = u.id
WHERE u.email = 'yacov@ygl.co.il'

UNION ALL

SELECT 
  'miron@it-gutu.co.il' as email,
  u.id as user_id,
  c.id as customer_id,
  c.full_name
FROM auth.users u
LEFT JOIN customers c ON c.user_id = u.id
WHERE u.email = 'miron@it-gutu.co.il';

-- 2. Compare article previews for both users
SELECT 
  'yacov@ygl.co.il' as user_email,
  COUNT(*) as total_previews,
  COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_previews,
  COUNT(CASE WHEN status = 'approved' THEN 1 END) as approved_previews
FROM article_previews ap
WHERE ap.user_id = (SELECT id FROM auth.users WHERE email = 'yacov@ygl.co.il')
   OR ap.customer_id = (SELECT c.id FROM customers c JOIN auth.users u ON c.user_id = u.id WHERE u.email = 'yacov@ygl.co.il')

UNION ALL

SELECT 
  'miron@it-gutu.co.il' as user_email,
  COUNT(*) as total_previews,
  COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_previews,
  COUNT(CASE WHEN status = 'approved' THEN 1 END) as approved_previews
FROM article_previews ap
WHERE ap.user_id = (SELECT id FROM auth.users WHERE email = 'miron@it-gutu.co.il')
   OR ap.customer_id = (SELECT c.id FROM customers c JOIN auth.users u ON c.user_id = u.id WHERE u.email = 'miron@it-gutu.co.il');

-- 3. Compare articles for both users
SELECT 
  'yacov@ygl.co.il' as user_email,
  COUNT(*) as total_articles,
  COUNT(CASE WHEN workflow_stage = 'awaiting_final_approval' THEN 1 END) as awaiting_approval,
  COUNT(CASE WHEN workflow_stage = 'queued_for_generation' THEN 1 END) as queued_generation
FROM articles a
WHERE a.user_id = (SELECT id FROM auth.users WHERE email = 'yacov@ygl.co.il')
   OR a.customer_id = (SELECT c.id FROM customers c JOIN auth.users u ON c.user_id = u.id WHERE u.email = 'yacov@ygl.co.il')

UNION ALL

SELECT 
  'miron@it-gutu.co.il' as user_email,
  COUNT(*) as total_articles,
  COUNT(CASE WHEN workflow_stage = 'awaiting_final_approval' THEN 1 END) as awaiting_approval,
  COUNT(CASE WHEN workflow_stage = 'queued_for_generation' THEN 1 END) as queued_generation
FROM articles a
WHERE a.user_id = (SELECT id FROM auth.users WHERE email = 'miron@it-gutu.co.il')
   OR a.customer_id = (SELECT c.id FROM customers c JOIN auth.users u ON c.user_id = u.id WHERE u.email = 'miron@it-gutu.co.il');

-- 4. Check if there are any orphaned previews (no user_id or customer_id)
SELECT 
  COUNT(*) as orphaned_previews,
  MIN(created_at) as oldest_orphaned,
  MAX(created_at) as newest_orphaned
FROM article_previews 
WHERE user_id IS NULL AND customer_id IS NULL;

-- 5. Check if there are any orphaned articles (no user_id or customer_id)
SELECT 
  COUNT(*) as orphaned_articles,
  MIN(created_at) as oldest_orphaned,
  MAX(created_at) as newest_orphaned
FROM articles 
WHERE user_id IS NULL AND customer_id IS NULL;

-- 6. Check YouTube channels for both users
SELECT 
  'yacov@ygl.co.il' as user_email,
  COUNT(*) as youtube_channels
FROM youtube_channels yc
WHERE yc.user_id = (SELECT id FROM auth.users WHERE email = 'yacov@ygl.co.il')
   OR yc.customer_id = (SELECT c.id FROM customers c JOIN auth.users u ON c.user_id = u.id WHERE u.email = 'yacov@ygl.co.il')

UNION ALL

SELECT 
  'miron@it-gutu.co.il' as user_email,
  COUNT(*) as youtube_channels
FROM youtube_channels yc
WHERE yc.user_id = (SELECT id FROM auth.users WHERE email = 'miron@it-gutu.co.il')
   OR yc.customer_id = (SELECT c.id FROM customers c JOIN auth.users u ON c.user_id = u.id WHERE u.email = 'miron@it-gutu.co.il');
