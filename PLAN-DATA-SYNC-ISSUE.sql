-- 🔍 PLAN DATA SYNCHRONIZATION ISSUE ANALYSIS
-- Multiple systems using different tables for plan data

-- Step 1: Check all tables that store plan information
SELECT 
    '📊 CUSTOMERS TABLE PLANS' as section,
    full_name,
    email,
    plan,
    plan_id,
    updated_at
FROM customers
ORDER BY full_name;

-- Step 2: Check billing_plans table
SELECT 
    '💳 BILLING PLANS TABLE' as section,
    id,
    name,
    price_usd,
    articles_per_month,
    scan_frequency_minutes,
    active,
    updated_at
FROM billing_plans
ORDER BY price_usd;

-- Step 3: Check if there are user_plan_overrides
SELECT 
    '🔧 USER PLAN OVERRIDES' as section,
    upo.id,
    c.full_name,
    c.email,
    bp.name as override_plan_name,
    upo.articles_per_month_override,
    upo.scan_frequency_override,
    upo.created_at
FROM user_plan_overrides upo
LEFT JOIN customers c ON upo.user_id = c.user_id
LEFT JOIN billing_plans bp ON upo.plan_id = bp.id
ORDER BY c.full_name;

-- Step 4: Check for any other plan-related tables
SELECT 
    table_name,
    column_name
FROM information_schema.columns 
WHERE column_name ILIKE '%plan%' 
    AND table_schema = 'public'
ORDER BY table_name, column_name;

-- Step 5: Identify the data mismatch
SELECT 
    '⚠️ PLAN DATA MISMATCH ANALYSIS' as section,
    c.full_name,
    c.email,
    c.plan as customer_plan,
    bp.name as billing_plan_name,
    bp.articles_per_month as billing_plan_articles,
    CASE 
        WHEN upo.id IS NOT NULL THEN 'Has Override'
        ELSE 'No Override'
    END as override_status,
    COALESCE(upo.articles_per_month_override, bp.articles_per_month, 50) as effective_articles_limit
FROM customers c
LEFT JOIN billing_plans bp ON c.plan_id = bp.id
LEFT JOIN user_plan_overrides upo ON c.user_id = upo.user_id
ORDER BY c.full_name;