-- 🔧 FIX UNLIMITED PLAN ISSUE
-- Check and create unlimited plan, then update user

-- Step 1: Check existing billing plans
SELECT 
    '📋 EXISTING BILLING PLANS' as section,
    id,
    name,
    price_usd,
    active
FROM billing_plans
ORDER BY price_usd;

-- Step 2: Check if unlimited plan exists
SELECT 
    '🔍 UNLIMITED PLAN CHECK' as section,
    CASE 
        WHEN EXISTS (SELECT 1 FROM billing_plans WHERE name ILIKE '%unlimited%' OR name ILIKE '%admin%')
        THEN '✅ Unlimited plan exists'
        ELSE '❌ Unlimited plan missing'
    END as unlimited_status;

-- Step 3: Create unlimited plan if it doesn't exist
INSERT INTO billing_plans (
    name,
    description,
    price_usd,
    price_ils,
    articles_per_month,
    scan_frequency_minutes,
    active,
    created_at,
    updated_at
) 
SELECT 
    'Unlimited Admin',
    'Unlimited access for administrators',
    0,
    0,
    999999,
    5,
    true,
    NOW(),
    NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM billing_plans 
    WHERE name ILIKE '%unlimited%' OR name ILIKE '%admin%'
);

-- Step 4: Get the unlimited plan ID
SELECT 
    '🎯 UNLIMITED PLAN DETAILS' as section,
    id,
    name,
    price_usd,
    articles_per_month
FROM billing_plans 
WHERE name ILIKE '%unlimited%' OR name ILIKE '%admin%'
LIMIT 1;

-- Step 5: Update your customer record to use unlimited plan
UPDATE customers 
SET 
    plan_id = (
        SELECT id FROM billing_plans 
        WHERE name ILIKE '%unlimited%' OR name ILIKE '%admin%'
        LIMIT 1
    ),
    plan = 'unlimited',
    automation_status = 'active',
    updated_at = NOW()
WHERE user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511';

-- Step 6: Verify the update worked
SELECT 
    '✅ USER PLAN UPDATE VERIFICATION' as result,
    c.full_name,
    c.email,
    c.plan,
    c.plan_id,
    bp.name as billing_plan_name,
    bp.articles_per_month
FROM customers c
LEFT JOIN billing_plans bp ON c.plan_id = bp.id
WHERE c.user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511';