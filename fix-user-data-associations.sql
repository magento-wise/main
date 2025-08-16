-- Fix data associations for user miron@it-gutu.co.il

-- 1. First, let's see what user and customer records exist
SELECT 
  u.id as user_id,
  u.email,
  c.id as customer_id,
  c.full_name,
  c.user_id as customer_user_id
FROM auth.users u
LEFT JOIN customers c ON c.user_id = u.id
WHERE u.email = 'miron@it-gutu.co.il';

-- 2. Check if this user has any YouTube channels
SELECT 
  yc.id,
  yc.channel_name,
  yc.channel_id,
  yc.user_id,
  yc.customer_id,
  yc.is_active
FROM youtube_channels yc
WHERE yc.user_id = (SELECT id FROM auth.users WHERE email = 'miron@it-gutu.co.il')
   OR yc.customer_id = (SELECT c.id FROM customers c JOIN auth.users u ON c.user_id = u.id WHERE u.email = 'miron@it-gutu.co.il');

-- 3. Check if there are any article previews that should be associated with this user
-- (Look for previews that might be orphaned or have wrong associations)
SELECT 
  ap.id,
  ap.suggested_title,
  ap.status,
  ap.user_id,
  ap.customer_id,
  ap.created_at
FROM article_previews ap
WHERE ap.user_id IS NULL 
  AND ap.customer_id IS NULL
  AND ap.created_at > NOW() - INTERVAL '7 days'
ORDER BY ap.created_at DESC
LIMIT 10;

-- 4. If the user has a customer record, associate orphaned previews with them
-- (This will help if there are previews without proper user associations)
UPDATE article_previews 
SET user_id = (SELECT id FROM auth.users WHERE email = 'miron@it-gutu.co.il'),
    customer_id = (SELECT c.id FROM customers c JOIN auth.users u ON c.user_id = u.id WHERE u.email = 'miron@it-gutu.co.il')
WHERE user_id IS NULL 
  AND customer_id IS NULL
  AND created_at > NOW() - INTERVAL '7 days';

-- 5. Check if there are any articles that should be associated with this user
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

-- 6. Associate orphaned articles with the user if needed
UPDATE articles 
SET user_id = (SELECT id FROM auth.users WHERE email = 'miron@it-gutu.co.il'),
    customer_id = (SELECT c.id FROM customers c JOIN auth.users u ON c.user_id = u.id WHERE u.email = 'miron@it-gutu.co.il')
WHERE user_id IS NULL 
  AND customer_id IS NULL
  AND created_at > NOW() - INTERVAL '7 days';

-- 7. Final check - count all data for this user
SELECT 
  'Article Previews' as data_type,
  COUNT(*) as count
FROM article_previews ap
WHERE ap.user_id = (SELECT id FROM auth.users WHERE email = 'miron@it-gutu.co.il')
   OR ap.customer_id = (SELECT c.id FROM customers c JOIN auth.users u ON c.user_id = u.id WHERE u.email = 'miron@it-gutu.co.il')

UNION ALL

SELECT 
  'Articles' as data_type,
  COUNT(*) as count
FROM articles a
WHERE a.user_id = (SELECT id FROM auth.users WHERE email = 'miron@it-gutu.co.il')
   OR a.customer_id = (SELECT c.id FROM customers c JOIN auth.users u ON c.user_id = u.id WHERE u.email = 'miron@it-gutu.co.il')

UNION ALL

SELECT 
  'YouTube Channels' as data_type,
  COUNT(*) as count
FROM youtube_channels yc
WHERE yc.user_id = (SELECT id FROM auth.users WHERE email = 'miron@it-gutu.co.il')
   OR yc.customer_id = (SELECT c.id FROM customers c JOIN auth.users u ON c.user_id = u.id WHERE u.email = 'miron@it-gutu.co.il');
