-- 🔍 DEBUG NEW SUGGESTIONS - Check What Data Actually Exists
-- Run this in Supabase SQL Editor to diagnose the issue

-- 1. Check current user context
SELECT 
    '🔍 CURRENT USER CONTEXT' as check_type,
    auth.uid() as current_user_id,
    (SELECT email FROM auth.users WHERE id = auth.uid()) as user_email;

-- 2. Check if any article_previews exist at all
SELECT 
    '📊 TOTAL ARTICLE PREVIEWS' as check_type,
    COUNT(*) as total_count,
    COUNT(*) FILTER (WHERE status = 'pending') as pending_count,
    COUNT(*) FILTER (WHERE user_id = auth.uid()) as user_previews_count,
    COUNT(*) FILTER (WHERE status = 'pending' AND user_id = auth.uid()) as user_pending_count
FROM article_previews;

-- 3. Check status distribution
SELECT 
    '📈 STATUS DISTRIBUTION' as check_type,
    status,
    COUNT(*) as count
FROM article_previews
GROUP BY status
ORDER BY count DESC;

-- 4. Check user_id distribution for pending previews
SELECT 
    '👥 USER DISTRIBUTION FOR PENDING' as check_type,
    user_id,
    (SELECT email FROM auth.users WHERE id = ap.user_id) as user_email,
    COUNT(*) as pending_count
FROM article_previews ap
WHERE status = 'pending'
GROUP BY user_id
ORDER BY pending_count DESC;

-- 5. Check recent article_previews for current user
SELECT 
    '📝 RECENT PREVIEWS FOR CURRENT USER' as check_type,
    id,
    video_title,
    suggested_title,
    status,
    created_at,
    user_id = auth.uid() as is_current_user
FROM article_previews
WHERE user_id = auth.uid()
ORDER BY created_at DESC
LIMIT 5;

-- 6. Check YouTube channels for current user
SELECT 
    '📺 YOUTUBE CHANNELS FOR CURRENT USER' as check_type,
    yc.id,
    yc.channel_name,
    yc.active_status,
    yc.created_at,
    c.user_id = auth.uid() as is_current_user
FROM youtube_channels yc
JOIN customers c ON c.id = yc.customer_id
WHERE c.user_id = auth.uid()
ORDER BY yc.created_at DESC;

-- 7. Check total youtube_channels for verification
SELECT 
    '🔍 TOTAL YOUTUBE CHANNELS IN SYSTEM' as check_type,
    COUNT(*) as total_channels,
    COUNT(*) FILTER (WHERE active_status = true) as active_channels
FROM youtube_channels;

-- 8. Check customer relationship
SELECT 
    '🏢 CUSTOMER RELATIONSHIP' as check_type,
    c.id as customer_id,
    c.user_id,
    c.user_id = auth.uid() as is_current_user,
    c.full_name,
    c.created_at
FROM customers c
WHERE c.user_id = auth.uid();

-- 9. Sample of all article_previews (to see data structure)
SELECT 
    '📋 SAMPLE ARTICLE PREVIEWS' as check_type,
    id,
    video_title,
    status,
    user_id,
    customer_id,
    created_at
FROM article_previews
ORDER BY created_at DESC
LIMIT 3;

-- 10. Check if there are any RLS policy issues
SELECT 
    '🔒 RLS POLICY TEST' as check_type,
    'Testing if we can see article_previews at all' as description,
    COUNT(*) as visible_previews
FROM article_previews;

-- 11. Final diagnosis
SELECT 
    '🎯 DIAGNOSIS SUMMARY' as check_type,
    CASE 
        WHEN (SELECT COUNT(*) FROM article_previews WHERE status = 'pending' AND user_id = auth.uid()) > 0 
        THEN '✅ Data exists - Frontend issue'
        WHEN (SELECT COUNT(*) FROM article_previews WHERE status = 'pending') > 0 
        THEN '⚠️ Data exists but wrong user_id'
        WHEN (SELECT COUNT(*) FROM article_previews) > 0 
        THEN '⚠️ Previews exist but wrong status'
        WHEN (SELECT COUNT(*) FROM youtube_channels WHERE user_id = auth.uid()) = 0 
        THEN '❌ No YouTube channels configured'
        ELSE '❌ No article_previews exist at all'
    END as diagnosis,
    
    CASE 
        WHEN (SELECT COUNT(*) FROM article_previews WHERE status = 'pending' AND user_id = auth.uid()) > 0 
        THEN 'Check NewSuggestionsTab.tsx query and filters'
        WHEN (SELECT COUNT(*) FROM article_previews WHERE status = 'pending') > 0 
        THEN 'Check user_id mismatch in article_previews'
        WHEN (SELECT COUNT(*) FROM article_previews) > 0 
        THEN 'Check status values - might need pending_preview instead of pending'
        WHEN (SELECT COUNT(*) FROM youtube_channels WHERE user_id = auth.uid()) = 0 
        THEN 'Add YouTube channels via Channel Manager'
        ELSE 'Check youtube-monitor function and YouTube channel processing'
    END as recommended_action;