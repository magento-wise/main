-- Check Users and Customers Status
-- Run this in Supabase SQL Editor to diagnose login issues

-- Step 1: Check if users exist in auth.users
SELECT 
    'AUTH USERS' as table_name,
    id as user_id,
    email,
    created_at,
    last_sign_in_at,
    email_confirmed_at
FROM auth.users 
WHERE email IN ('yacov@ygl.co.il', 'miron@it-guru.co.il')
ORDER BY email;

-- Step 2: Check if customers exist in public.customers
SELECT 
    'CUSTOMERS' as table_name,
    id as customer_id,
    user_id,
    email,
    full_name,
    plan,
    automation_status,
    created_at,
    updated_at
FROM public.customers 
WHERE email IN ('yacov@ygl.co.il', 'miron@it-guru.co.il')
ORDER BY email;

-- Step 3: Check if there are any customer_id columns still in use
SELECT 
    'CUSTOMER_ID COLUMNS' as info,
    table_name,
    column_name,
    data_type
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND column_name = 'customer_id'
AND table_name IN (
    'articles', 'youtube_channels', 'article_banners', 
    'notifications', 'platform_connections', 'publishing_queue',
    'reviews', 'ai_service_usage', 'seo_keywords', 'support_tickets',
    'token_transactions', 'user_banner_settings', 'user_prompts'
)
ORDER BY table_name;

-- Step 4: Check if user_id columns exist
SELECT 
    'USER_ID COLUMNS' as info,
    table_name,
    column_name,
    data_type
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND column_name = 'user_id'
AND table_name IN (
    'articles', 'youtube_channels', 'article_banners', 
    'notifications', 'platform_connections', 'publishing_queue',
    'reviews', 'ai_service_usage', 'seo_keywords', 'support_tickets',
    'token_transactions', 'user_banner_settings', 'user_prompts'
)
ORDER BY table_name;

-- Step 5: Check RLS policies
SELECT 
    'RLS POLICIES' as info,
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies 
WHERE schemaname = 'public'
AND tablename IN ('customers', 'articles', 'youtube_channels')
ORDER BY tablename, policyname;

-- Step 6: Check if the approve_preview_safely function exists and works
SELECT 
    'FUNCTIONS' as info,
    routine_name,
    routine_type,
    data_type
FROM information_schema.routines 
WHERE routine_schema = 'public'
AND routine_name IN ('approve_preview_safely', 'approve_and_generate_article')
ORDER BY routine_name;
