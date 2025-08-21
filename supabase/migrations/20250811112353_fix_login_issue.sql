-- Fix Login Issue for yacov@ygl.co.il and miron@it-guru.co.il
-- This migration ensures customer records exist and are properly linked

-- Step 1: Create or update customer records for these users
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

-- Step 2: Ensure RLS policies are properly configured for customers table
-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view own customer data" ON public.customers;
DROP POLICY IF EXISTS "Users can update own customer data" ON public.customers;
DROP POLICY IF EXISTS "Users can insert own customer data" ON public.customers;

-- Create new policies that work with user_id
CREATE POLICY "Users can view own customer data" ON public.customers
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own customer data" ON public.customers
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own customer data" ON public.customers
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Step 3: Ensure the customers table has the correct structure
-- Add user_id column if it doesn't exist
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

-- Create index on user_id for better performance
CREATE INDEX IF NOT EXISTS idx_customers_user_id ON public.customers(user_id);

-- Step 4: Update any existing customer records that might have NULL user_id
-- This is a safety measure in case some records were created without user_id
UPDATE public.customers 
SET user_id = (
    SELECT id FROM auth.users 
    WHERE email = customers.email
    LIMIT 1
)
WHERE user_id IS NULL 
AND email IN ('yacov@ygl.co.il', 'miron@it-guru.co.il');
