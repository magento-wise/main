-- 🔧 COMPREHENSIVE USER PLAN FIX FOR miron@it-gutu.co.il
-- This script will diagnose and fix the unlimited plan issue

-- Step 1: Find the user by email
SELECT 
    '🔍 STEP 1: FINDING USER' as step,
    u.id as user_id,
    u.email,
    u.created_at as user_created_at
FROM auth.users u
WHERE u.email = 'miron@it-gutu.co.il';

-- Step 2: Check current customer record
SELECT 
    '🔍 STEP 2: CURRENT CUSTOMER RECORD' as step,
    c.id as customer_id,
    c.user_id,
    c.email,
    c.full_name,
    c.plan,
    c.plan_id,
    c.strategy_settings,
    c.created_at as customer_created_at,
    c.updated_at as customer_updated_at
FROM customers c
WHERE c.email = 'miron@it-gutu.co.il';

-- Step 3: Check existing billing plans
SELECT 
    '🔍 STEP 3: EXISTING BILLING PLANS' as step,
    id,
    name,
    price_usd,
    max_channels,
    max_articles_per_month,
    active,
    created_at
FROM billing_plans
ORDER BY price_usd;

-- Step 4: Check if unlimited plan exists
SELECT 
    '🔍 STEP 4: UNLIMITED PLAN CHECK' as step,
    CASE 
        WHEN EXISTS (SELECT 1 FROM billing_plans WHERE name ILIKE '%unlimited%' OR name ILIKE '%admin%')
        THEN '✅ Unlimited plan exists'
        ELSE '❌ Unlimited plan missing'
    END as unlimited_status;

-- Step 5: Create unlimited plan if it doesn't exist
INSERT INTO billing_plans (
    name,
    description,
    price_usd,
    scan_frequency_minutes,
    max_channels,
    max_articles_per_month,
    max_users,
    active,
    created_at,
    updated_at
) 
SELECT 
    'Unlimited Admin',
    'Unlimited access for administrators and owners',
    0.00,
    5, -- 5 minutes scan frequency
    999999, -- Unlimited channels
    999999, -- Unlimited articles
    999999, -- Unlimited users
    true,
    NOW(),
    NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM billing_plans 
    WHERE name ILIKE '%unlimited%' OR name ILIKE '%admin%'
);

-- Step 6: Get the unlimited plan ID
SELECT 
    '🔍 STEP 6: UNLIMITED PLAN DETAILS' as step,
    id as unlimited_plan_id,
    name,
    price_usd,
    max_channels,
    max_articles_per_month,
    active
FROM billing_plans 
WHERE name ILIKE '%unlimited%' OR name ILIKE '%admin%'
LIMIT 1;

-- Step 7: Update customer record to use unlimited plan
UPDATE customers 
SET 
    plan_id = (
        SELECT id FROM billing_plans 
        WHERE name ILIKE '%unlimited%' OR name ILIKE '%admin%'
        LIMIT 1
    ),
    plan = 'unlimited',
    updated_at = NOW()
WHERE email = 'miron@it-gutu.co.il';

-- Step 8: Verify the update worked
SELECT 
    '✅ STEP 8: USER PLAN UPDATE VERIFICATION' as step,
    c.full_name,
    c.email,
    c.plan,
    c.plan_id,
    bp.name as billing_plan_name,
    bp.max_channels,
    bp.max_articles_per_month,
    bp.active as plan_active
FROM customers c
LEFT JOIN billing_plans bp ON c.plan_id = bp.id
WHERE c.email = 'miron@it-gutu.co.il';

-- Step 9: Test the get_user_effective_limits function
SELECT 
    '🧪 STEP 9: TESTING LIMITS FUNCTION' as step,
    (SELECT get_user_effective_limits(c.user_id)) as limits_result
FROM customers c
WHERE c.email = 'miron@it-gutu.co.il';

-- Step 10: Check current channel count for the user
SELECT 
    '🔍 STEP 10: CURRENT CHANNEL COUNT' as step,
    COUNT(*) as current_channels,
    COUNT(CASE WHEN active_status = true THEN 1 END) as active_channels
FROM youtube_channels yc
JOIN customers c ON yc.user_id = c.user_id
WHERE c.email = 'miron@it-gutu.co.il';

-- Step 11: Check if there are any user plan overrides
SELECT 
    '🔍 STEP 11: USER PLAN OVERRIDES' as step,
    upo.id,
    upo.user_id,
    upo.plan_id,
    upo.max_channels_override,
    upo.articles_per_month_override,
    upo.created_at
FROM user_plan_overrides upo
JOIN customers c ON upo.user_id = c.user_id
WHERE c.email = 'miron@it-gutu.co.il';

-- Step 12: Clear any existing overrides that might be limiting the user
DELETE FROM user_plan_overrides 
WHERE user_id IN (
    SELECT user_id FROM customers WHERE email = 'miron@it-gutu.co.il'
);

-- Step 13: Final verification - test the complete flow
SELECT 
    '🎯 STEP 13: FINAL VERIFICATION' as step,
    'User should now have unlimited access' as status,
    c.plan as current_plan,
    bp.name as billing_plan_name,
    bp.max_channels as channel_limit,
    bp.max_articles_per_month as article_limit
FROM customers c
LEFT JOIN billing_plans bp ON c.plan_id = bp.id
WHERE c.email = 'miron@it-gutu.co.il';
