-- Check if miron@it-gutu.co.il exists and has proper setup

-- 1. Check if the user exists in auth.users
SELECT 
  id,
  email,
  created_at,
  last_sign_in_at
FROM auth.users 
WHERE email = 'miron@it-gutu.co.il';

-- 2. Check if the user has a customer record
SELECT 
  c.id,
  c.full_name,
  c.user_id,
  c.created_at
FROM customers c
JOIN auth.users u ON c.user_id = u.id
WHERE u.email = 'miron@it-gutu.co.il';

-- 3. Check if there are any orphaned previews that could be assigned to this user
SELECT 
  COUNT(*) as orphaned_previews,
  MIN(created_at) as oldest,
  MAX(created_at) as newest
FROM article_previews 
WHERE user_id IS NULL AND customer_id IS NULL;

-- 4. Check if there are any orphaned articles that could be assigned to this user
SELECT 
  COUNT(*) as orphaned_articles,
  MIN(created_at) as oldest,
  MAX(created_at) as newest
FROM articles 
WHERE user_id IS NULL AND customer_id IS NULL;

-- 5. Check if this user has any YouTube channels configured
SELECT 
  yc.id,
  yc.channel_name,
  yc.channel_id,
  yc.is_active,
  yc.created_at
FROM youtube_channels yc
WHERE yc.user_id = (SELECT id FROM auth.users WHERE email = 'miron@it-gutu.co.il')
   OR yc.customer_id = (SELECT c.id FROM customers c JOIN auth.users u ON c.user_id = u.id WHERE u.email = 'miron@it-gutu.co.il');

-- 6. Check if there are any recent previews that might belong to this user
-- (Look for previews created in the last 7 days without user association)
SELECT 
  id,
  suggested_title,
  status,
  created_at,
  video_id,
  channel_name
FROM article_previews 
WHERE created_at > NOW() - INTERVAL '7 days'
  AND (user_id IS NULL OR customer_id IS NULL)
ORDER BY created_at DESC
LIMIT 10;
