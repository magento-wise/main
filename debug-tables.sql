-- Debug script to check table structures and data

-- 1. Check if tables exist
SELECT 
    table_name,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_schema = 'public' 
    AND table_name IN ('articles', 'article_previews', 'customers')
ORDER BY table_name, ordinal_position;

-- 2. Check customers table
SELECT 
    'customers' as table_name,
    COUNT(*) as total_records,
    COUNT(DISTINCT user_id) as unique_users,
    COUNT(DISTINCT id) as unique_customers
FROM customers;

-- 3. Check article_previews table
SELECT 
    'article_previews' as table_name,
    COUNT(*) as total_records,
    COUNT(DISTINCT user_id) as unique_users,
    COUNT(DISTINCT customer_id) as unique_customers,
    COUNT(DISTINCT status) as unique_statuses,
    status,
    COUNT(*) as count_per_status
FROM article_previews 
GROUP BY status
ORDER BY count_per_status DESC;

-- 4. Check articles table
SELECT 
    'articles' as table_name,
    COUNT(*) as total_records,
    COUNT(DISTINCT customer_id) as unique_customers,
    COUNT(DISTINCT workflow_stage) as unique_stages,
    workflow_stage,
    status,
    COUNT(*) as count_per_stage_status
FROM articles 
GROUP BY workflow_stage, status
ORDER BY workflow_stage, status;

-- 5. Check for specific user data (replace with actual user_id)
SELECT 
    'user_data' as info,
    c.id as customer_id,
    c.user_id,
    c.full_name,
    COUNT(DISTINCT ap.id) as preview_count,
    COUNT(DISTINCT a.id) as article_count
FROM customers c
LEFT JOIN article_previews ap ON c.id = ap.customer_id OR c.user_id = ap.user_id
LEFT JOIN articles a ON c.id = a.customer_id
WHERE c.user_id = 'your-user-id-here' -- Replace with actual user_id
GROUP BY c.id, c.user_id, c.full_name;

-- 6. Check recent data
SELECT 
    'recent_previews' as info,
    id,
    suggested_title,
    status,
    created_at,
    CASE 
        WHEN customer_id IS NOT NULL THEN 'customer_id'
        WHEN user_id IS NOT NULL THEN 'user_id'
        ELSE 'no_id'
    END as id_type
FROM article_previews 
ORDER BY created_at DESC 
LIMIT 10;

SELECT 
    'recent_articles' as info,
    id,
    title,
    workflow_stage,
    status,
    created_at
FROM articles 
ORDER BY created_at DESC 
LIMIT 10; 