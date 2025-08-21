-- Fix Login Issue - Handle Missing Users
-- This migration creates customer records even if users don't exist in auth.users yet

-- Step 1: Create customer records for the specific emails (without requiring user_id)
-- This allows the system to work even if users haven't been created in Supabase Auth yet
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

-- Step 2: Update existing customer records with user_id if users exist
UPDATE public.customers 
SET user_id = (
    SELECT id FROM auth.users 
    WHERE email = customers.email
    LIMIT 1
)
WHERE user_id IS NULL 
AND email IN ('yacov@ygl.co.il', 'miron@it-guru.co.il')
AND EXISTS (
    SELECT 1 FROM auth.users 
    WHERE email = customers.email
);

-- Step 3: Ensure RLS policies work with both user_id and email
-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view own customer data" ON public.customers;
DROP POLICY IF EXISTS "Users can update own customer data" ON public.customers;
DROP POLICY IF EXISTS "Users can insert own customer data" ON public.customers;

-- Create new policies that work with both user_id and email
CREATE POLICY "Users can view own customer data" ON public.customers
    FOR SELECT USING (
        auth.uid() = user_id OR 
        auth.jwt() ->> 'email' = email
    );

CREATE POLICY "Users can update own customer data" ON public.customers
    FOR UPDATE USING (
        auth.uid() = user_id OR 
        auth.jwt() ->> 'email' = email
    );

CREATE POLICY "Users can insert own customer data" ON public.customers
    FOR INSERT WITH CHECK (
        auth.uid() = user_id OR 
        auth.jwt() ->> 'email' = email
    );

-- Step 4: Create a function to link customer records when users are created
CREATE OR REPLACE FUNCTION link_customer_to_user()
RETURNS TRIGGER AS $$
BEGIN
    -- When a new user is created, try to link them to an existing customer record
    UPDATE public.customers 
    SET user_id = NEW.id
    WHERE email = NEW.email 
    AND user_id IS NULL;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 5: Create trigger to automatically link customers when users are created
DROP TRIGGER IF EXISTS link_customer_on_user_creation ON auth.users;
CREATE TRIGGER link_customer_on_user_creation
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION link_customer_to_user();

-- Step 6: Ensure the customers table has the correct structure
-- Add user_id column if it doesn't exist
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

-- Create index on user_id for better performance
CREATE INDEX IF NOT EXISTS idx_customers_user_id ON public.customers(user_id);

-- Create index on email for better performance
CREATE INDEX IF NOT EXISTS idx_customers_email ON public.customers(email);
