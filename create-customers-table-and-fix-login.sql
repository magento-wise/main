-- Create Customers Table and Fix Login Issue
-- This script creates the customers table if it doesn't exist and adds customer records

-- Step 1: Create the customers table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    full_name TEXT,
    company_name TEXT,
    plan TEXT DEFAULT 'basic',
    automation_status TEXT DEFAULT 'inactive',
    strategy_settings JSONB DEFAULT '{}',
    wordpress_url TEXT,
    wordpress_username TEXT,
    wordpress_password TEXT,
    wordpress_default_category TEXT,
    publishing_mode TEXT DEFAULT 'manual',
    brand_settings JSONB DEFAULT '{}',
    airtable_table_id TEXT,
    activepieces_workflow_id TEXT,
    audience_challenges TEXT[] DEFAULT '{}',
    audience_aspirations TEXT,
    website_analysis_data JSONB DEFAULT '{}',
    welcome_popup_seen BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 2: Enable Row Level Security on the customers table
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;

-- Step 3: Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_customers_user_id ON public.customers(user_id);
CREATE INDEX IF NOT EXISTS idx_customers_email ON public.customers(email);
CREATE INDEX IF NOT EXISTS idx_customers_plan ON public.customers(plan);
CREATE INDEX IF NOT EXISTS idx_customers_automation_status ON public.customers(automation_status);

-- Step 4: Create RLS policies
DROP POLICY IF EXISTS "Users can view own customer data" ON public.customers;
DROP POLICY IF EXISTS "Users can update own customer data" ON public.customers;
DROP POLICY IF EXISTS "Users can insert own customer data" ON public.customers;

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

-- Step 5: Create customer records for the specific emails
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

-- Step 6: Update existing customer records with user_id if users exist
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

-- Step 7: Create a function to link customer records when users are created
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

-- Step 8: Create trigger to automatically link customers when users are created
DROP TRIGGER IF EXISTS link_customer_on_user_creation ON auth.users;
CREATE TRIGGER link_customer_on_user_creation
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION link_customer_to_user();

-- Step 9: Verify the setup
SELECT 
    'VERIFICATION' as step,
    (SELECT COUNT(*) FROM public.customers WHERE email IN ('yacov@ygl.co.il', 'miron@it-guru.co.il')) as customer_records_created,
    (SELECT COUNT(*) FROM pg_policies WHERE tablename = 'customers') as rls_policies_created,
    (SELECT COUNT(*) FROM pg_trigger WHERE tgname = 'link_customer_on_user_creation') as trigger_created;
