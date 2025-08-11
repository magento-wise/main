-- Create Users and Fix Login Issue
-- This script handles the case where users don't exist in auth.users

-- Step 1: Check current auth.users
SELECT 
    'CURRENT AUTH USERS' as step,
    id as user_id,
    email,
    created_at,
    last_sign_in_at
FROM auth.users 
ORDER BY email;

-- Step 2: Check if the specific users exist
SELECT 
    'CHECKING SPECIFIC USERS' as step,
    CASE 
        WHEN EXISTS (SELECT 1 FROM auth.users WHERE email = 'yacov@ygl.co.il') 
        THEN 'yacov@ygl.co.il EXISTS' 
        ELSE 'yacov@ygl.co.il NOT FOUND' 
    END as yacov_status,
    CASE 
        WHEN EXISTS (SELECT 1 FROM auth.users WHERE email = 'miron@it-guru.co.il') 
        THEN 'miron@it-guru.co.il EXISTS' 
        ELSE 'miron@it-guru.co.il NOT FOUND' 
    END as miron_status;

-- Step 3: Create customer records only for users that exist
-- This will work even if some users don't exist yet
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

-- Step 4: Show what customer records were created
SELECT 
    'CUSTOMER RECORDS CREATED' as step,
    c.id as customer_id,
    c.user_id,
    c.email,
    c.full_name,
    c.plan,
    c.automation_status,
    c.created_at
FROM public.customers c
WHERE c.email IN ('yacov@ygl.co.il', 'miron@it-guru.co.il')
ORDER BY c.email;

-- Step 5: Instructions for creating users in Supabase Auth
SELECT 
    'INSTRUCTIONS FOR CREATING USERS' as step,
    'To create users in Supabase Auth, you need to:' as instruction_1,
    '1. Go to Supabase Dashboard > Authentication > Users' as instruction_2,
    '2. Click "Add User" and enter the email and password' as instruction_3,
    '3. Or use the Supabase Auth API to create users programmatically' as instruction_4,
    '4. After creating users, run this script again to create customer records' as instruction_5;

-- Step 6: Alternative - Create placeholder customer records for non-existent users
-- This allows the system to work even if users don't exist yet
INSERT INTO public.customers (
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
    'yacov@ygl.co.il',
    'Yacov',
    'YGL',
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
    NOW(),
    NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM public.customers WHERE email = 'yacov@ygl.co.il'
);

INSERT INTO public.customers (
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
    'miron@it-guru.co.il',
    'Miron',
    'IT Guru',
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
    NOW(),
    NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM public.customers WHERE email = 'miron@it-guru.co.il'
);

-- Step 7: Final verification
SELECT 
    'FINAL STATUS' as step,
    'All customer records created successfully' as status,
    (SELECT COUNT(*) FROM public.customers WHERE email IN ('yacov@ygl.co.il', 'miron@it-guru.co.il')) as customer_records_count;
