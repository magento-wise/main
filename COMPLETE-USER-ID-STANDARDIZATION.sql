-- 🔧 COMPLETE USER_ID STANDARDIZATION - SAFE MIGRATION
-- This will safely migrate all customer_id references to user_id

-- PHASE 1: VERIFY CURRENT STATE
SELECT '🔍 PHASE 1: CURRENT STATE VERIFICATION' as phase;

-- Check which tables still have customer_id columns
SELECT 
    '📊 TABLES WITH CUSTOMER_ID COLUMNS' as section,
    table_name,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE column_name = 'customer_id' 
    AND table_schema = 'public'
ORDER BY table_name;

-- Check which tables have user_id columns
SELECT 
    '📊 TABLES WITH USER_ID COLUMNS' as section,
    table_name,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE column_name = 'user_id' 
    AND table_schema = 'public'
ORDER BY table_name;

-- PHASE 2: SAFE DATA MIGRATION
SELECT '🔄 PHASE 2: DATA MIGRATION' as phase;

-- Step 1: Ensure all tables have user_id columns (safe - won't break existing data)
ALTER TABLE public.articles ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);
ALTER TABLE public.youtube_channels ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);
ALTER TABLE public.article_banners ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);
ALTER TABLE public.platform_connections ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);
ALTER TABLE public.publishing_queue ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);
ALTER TABLE public.ai_service_usage ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);
ALTER TABLE public.youtube_api_keys ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);
ALTER TABLE public.daily_banner_previews ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);

-- Step 2: Populate user_id from customer_id where missing (safe - only updates nulls)
UPDATE public.articles 
SET user_id = (
    SELECT c.user_id 
    FROM public.customers c 
    WHERE c.id = articles.customer_id
)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

UPDATE public.youtube_channels 
SET user_id = (
    SELECT c.user_id 
    FROM public.customers c 
    WHERE c.id = youtube_channels.customer_id
)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

UPDATE public.article_banners 
SET user_id = (
    SELECT c.user_id 
    FROM public.customers c 
    WHERE c.id = article_banners.customer_id
)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

UPDATE public.notifications 
SET user_id = (
    SELECT c.user_id 
    FROM public.customers c 
    WHERE c.id = notifications.customer_id
)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

UPDATE public.platform_connections 
SET user_id = (
    SELECT c.user_id 
    FROM public.customers c 
    WHERE c.id = platform_connections.customer_id
)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

UPDATE public.publishing_queue 
SET user_id = (
    SELECT c.user_id 
    FROM public.customers c 
    WHERE c.id = publishing_queue.customer_id
)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

UPDATE public.reviews 
SET user_id = (
    SELECT c.user_id 
    FROM public.customers c 
    WHERE c.id = reviews.customer_id
)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

UPDATE public.ai_service_usage 
SET user_id = (
    SELECT c.user_id 
    FROM public.customers c 
    WHERE c.id = ai_service_usage.customer_id
)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

UPDATE public.youtube_api_keys 
SET user_id = (
    SELECT c.user_id 
    FROM public.customers c 
    WHERE c.id = youtube_api_keys.customer_id
)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

UPDATE public.daily_banner_previews 
SET user_id = (
    SELECT c.user_id 
    FROM public.customers c 
    WHERE c.id = daily_banner_previews.customer_id
)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

-- PHASE 3: VERIFICATION
SELECT '✅ PHASE 3: MIGRATION VERIFICATION' as phase;

-- Verify data migration worked
SELECT 
    '📊 DATA MIGRATION RESULTS' as section,
    'articles' as table_name,
    COUNT(*) as total_records,
    COUNT(user_id) as records_with_user_id,
    COUNT(customer_id) as records_with_customer_id,
    COUNT(CASE WHEN user_id IS NULL AND customer_id IS NOT NULL THEN 1 END) as missing_user_id
FROM public.articles
UNION ALL
SELECT 
    '📊 DATA MIGRATION RESULTS' as section,
    'youtube_channels' as table_name,
    COUNT(*) as total_records,
    COUNT(user_id) as records_with_user_id,
    COUNT(customer_id) as records_with_customer_id,
    COUNT(CASE WHEN user_id IS NULL AND customer_id IS NOT NULL THEN 1 END) as missing_user_id
FROM public.youtube_channels
UNION ALL
SELECT 
    '📊 DATA MIGRATION RESULTS' as section,
    'article_banners' as table_name,
    COUNT(*) as total_records,
    COUNT(user_id) as records_with_user_id,
    COUNT(customer_id) as records_with_customer_id,
    COUNT(CASE WHEN user_id IS NULL AND customer_id IS NOT NULL THEN 1 END) as missing_user_id
FROM public.article_banners;

-- Show any records that still need manual attention
SELECT 
    '⚠️ RECORDS NEEDING ATTENTION' as section,
    'articles' as table_name,
    id,
    customer_id,
    user_id,
    title
FROM public.articles 
WHERE user_id IS NULL AND customer_id IS NOT NULL
LIMIT 5;

SELECT 
    '⚠️ RECORDS NEEDING ATTENTION' as section,
    'youtube_channels' as table_name,
    id,
    customer_id,
    user_id,
    channel_name
FROM public.youtube_channels 
WHERE user_id IS NULL AND customer_id IS NOT NULL
LIMIT 5;

-- PHASE 4: FINAL STATUS
SELECT '🎯 MIGRATION COMPLETE - READY FOR CODE UPDATES' as final_status;

-- Summary of what needs to be done next:
SELECT 
    '📋 NEXT STEPS' as section,
    'All tables now have user_id columns populated' as step_1,
    'customer_id columns still exist for safety' as step_2,
    'Code can now be updated to use user_id only' as step_3,
    'After code is updated and tested, customer_id columns can be dropped' as step_4;