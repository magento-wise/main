-- Debug why user miron@it-gutu.co.il isn't seeing new suggestions

-- 1. Find the user and their customer record
SELECT 
  u.id as user_id,
  u.email,
  c.id as customer_id,
  c.full_name,
  c.user_id as customer_user_id
FROM auth.users u
LEFT JOIN customers c ON c.user_id = u.id
WHERE u.email = 'miron@it-gutu.co.il';

-- 2. Check if this user has any article previews
SELECT 
  ap.id,
  ap.suggested_title,
  ap.status,
  ap.user_id,
  ap.customer_id,
  ap.created_at
FROM article_previews ap
WHERE ap.user_id = (SELECT id FROM auth.users WHERE email = 'miron@it-gutu.co.il')
   OR ap.customer_id = (SELECT c.id FROM customers c JOIN auth.users u ON c.user_id = u.id WHERE u.email = 'miron@it-gutu.co.il')
ORDER BY ap.created_at DESC
LIMIT 10;

-- 3. Check if this user has any articles
SELECT 
  a.id,
  a.title,
  a.workflow_stage,
  a.status,
  a.user_id,
  a.customer_id,
  a.created_at
FROM articles a
WHERE a.user_id = (SELECT id FROM auth.users WHERE email = 'miron@it-gutu.co.il')
   OR a.customer_id = (SELECT c.id FROM customers c JOIN auth.users u ON c.user_id = u.id WHERE u.email = 'miron@it-gutu.co.il')
ORDER BY a.created_at DESC
LIMIT 10;

-- 4. Check if this user has any YouTube channels configured
SELECT 
  yc.id,
  yc.channel_name,
  yc.channel_id,
  yc.user_id,
  yc.customer_id,
  yc.is_active,
  yc.created_at
FROM youtube_channels yc
WHERE yc.user_id = (SELECT id FROM auth.users WHERE email = 'miron@it-gutu.co.il')
   OR yc.customer_id = (SELECT c.id FROM customers c JOIN auth.users u ON c.user_id = u.id WHERE u.email = 'miron@it-gutu.co.il')
ORDER BY yc.created_at DESC;

-- 5. Check recent YouTube video processing for this user's channels
SELECT 
  yov.id,
  yov.video_id,
  yov.channel_id,
  yov.status,
  yov.created_at,
  yov.last_processed_at
FROM youtube_org_videos yov
WHERE yov.organization_id = (SELECT c.id FROM customers c JOIN auth.users u ON c.user_id = u.id WHERE u.email = 'miron@it-gutu.co.il')
  AND yov.created_at > NOW() - INTERVAL '24 hours'
ORDER BY yov.created_at DESC
LIMIT 10;

-- 6. Check if there are any pending previews for this user
SELECT 
  COUNT(*) as total_previews,
  COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_previews,
  COUNT(CASE WHEN status = 'approved' THEN 1 END) as approved_previews,
  COUNT(CASE WHEN status = 'rejected' THEN 1 END) as rejected_previews
FROM article_previews ap
WHERE ap.user_id = (SELECT id FROM auth.users WHERE email = 'miron@it-gutu.co.il')
   OR ap.customer_id = (SELECT c.id FROM customers c JOIN auth.users u ON c.user_id = u.id WHERE u.email = 'miron@it-gutu.co.il');
