-- Fix Login Issue for yacov@ygl.co.il and miron@it-guru.co.il
-- This script ensures customer records exist and are properly linked

-- Step 1: Check if users exist in auth.users
SELECT 
    'CHECKING AUTH USERS' as step,
    id as user_id,
    email,
    created_at
FROM auth.users 
WHERE email IN ('yacov@ygl.co.il', 'miron@it-guru.co.il')
ORDER BY email;

-- Step 2: Create or update customer records for these users
INSERT INTO public.customers (
    user_id,
    email,
    full_name,
    company_name,
    plan,
    automation_status,
    strategy_settings,
    created_at,
    updated_at
)
SELECT 
    u.id,
    u.email,
    CASE 
        WHEN u.email = 'yacov@ygl.co.il' THEN 'Yacov'
        WHEN u.email = 'miron@it-guru.co.il' THEN 'Miron'
        ELSE 'User'
    END,
    CASE 
        WHEN u.email = 'yacov@ygl.co.il' THEN 'YGL'
        WHEN u.email = 'miron@it-guru.co.il' THEN 'IT Guru'
        ELSE 'Company'
    END,
    'unlimited',
    'active',
    '{
        "contentGoal": "brandBuilding",
        "messageStyle": ["authoritative"],
        "language": "english",
        "audienceProfile": {
            "ageGroup": "millennials",
            "genderFocus": "neutral",
            "incomeLevel": "middle",
            "education": "university",
            "professionalLevel": "mid-management",
            "companySize": "not-available",
            "techSavviness": "comfortable",
            "lifestyle": "balanced"
        },
        "contentDepth": "overview",
        "communicationStyle": "semiformal",
        "campaignStrategy": "standalone",
        "contentLength": "middle",
        "customPrompt": ""
    }'::jsonb,
    COALESCE(u.created_at, NOW()),
    NOW()
FROM auth.users u
WHERE u.email IN ('yacov@ygl.co.il', 'miron@it-guru.co.il')
ON CONFLICT (user_id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = EXCLUDED.full_name,
    company_name = EXCLUDED.company_name,
    plan = EXCLUDED.plan,
    automation_status = EXCLUDED.automation_status,
    strategy_settings = EXCLUDED.strategy_settings,
    updated_at = NOW();

-- Step 3: Verify the customer records were created
SELECT 
    'VERIFYING CUSTOMER RECORDS' as step,
    c.id as customer_id,
    c.user_id,
    c.email,
    c.full_name,
    c.plan,
    c.automation_status,
    c.created_at
FROM public.customers c
JOIN auth.users u ON c.user_id = u.id
WHERE u.email IN ('yacov@ygl.co.il', 'miron@it-guru.co.il')
ORDER BY c.email;

-- Step 4: Ensure RLS policies allow access
-- Check if RLS is enabled on customers table
SELECT 
    'RLS STATUS' as step,
    schemaname,
    tablename,
    rowsecurity
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename = 'customers';

-- Step 5: Show current RLS policies for customers table
SELECT 
    'CUSTOMERS RLS POLICIES' as step,
    policyname,
    permissive,
    roles,
    cmd,
    qual
FROM pg_policies 
WHERE schemaname = 'public' 
AND tablename = 'customers'
ORDER BY policyname;

-- Step 6: Test if the users can access their customer data
-- This simulates what the frontend would query
SELECT 
    'TESTING ACCESS' as step,
    u.email,
    u.id as user_id,
    (SELECT COUNT(*) FROM public.customers WHERE user_id = u.id) as customer_records_count,
    (SELECT id FROM public.customers WHERE user_id = u.id LIMIT 1) as customer_id
FROM auth.users u
WHERE u.email IN ('yacov@ygl.co.il', 'miron@it-guru.co.il')
ORDER BY u.email;
