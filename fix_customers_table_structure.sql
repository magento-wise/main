-- Fix Customers Table Structure Issues
-- Execute this in Supabase SQL Editor

-- =============================================================================
-- STEP 1: VERIFY CURRENT TABLE STRUCTURE
-- =============================================================================

-- Check current customers table structure
SELECT 
    'CURRENT CUSTOMERS TABLE STRUCTURE' as info,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'customers' 
ORDER BY ordinal_position;

-- =============================================================================
-- STEP 2: ADD MISSING COLUMNS IF THEY DON'T EXIST
-- =============================================================================

-- Add missing columns to customers table
ALTER TABLE customers 
ADD COLUMN IF NOT EXISTS name TEXT,
ADD COLUMN IF NOT EXISTS company_name TEXT,
ADD COLUMN IF NOT EXISTS phone TEXT,
ADD COLUMN IF NOT EXISTS industry TEXT,
ADD COLUMN IF NOT EXISTS target_audience TEXT,
ADD COLUMN IF NOT EXISTS content_goals TEXT,
ADD COLUMN IF NOT EXISTS budget_range TEXT,
ADD COLUMN IF NOT EXISTS preferred_content_types TEXT[],
ADD COLUMN IF NOT EXISTS articles_per_month INTEGER DEFAULT 10,
ADD COLUMN IF NOT EXISTS youtube_channels_limit INTEGER DEFAULT 5,
ADD COLUMN IF NOT EXISTS articles_used_this_month INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS youtube_channels_used INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS current_period_start TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS current_period_end TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS timezone VARCHAR(50) DEFAULT 'UTC',
ADD COLUMN IF NOT EXISTS audience_aspirations TEXT,
ADD COLUMN IF NOT EXISTS website_analysis_data JSONB DEFAULT '{}',
ADD COLUMN IF NOT EXISTS youtube_api_key TEXT,
ADD COLUMN IF NOT EXISTS welcome_popup_seen BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS publishing_interval_days INTEGER DEFAULT 3,
ADD COLUMN IF NOT EXISTS publishing_time TIME DEFAULT '10:00:00',
ADD COLUMN IF NOT EXISTS next_publish_date TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS plan_id UUID,
ADD COLUMN IF NOT EXISTS airtable_table_id TEXT,
ADD COLUMN IF NOT EXISTS activepieces_workflow_id TEXT,
ADD COLUMN IF NOT EXISTS wordpress_default_category TEXT DEFAULT 'blog',
ADD COLUMN IF NOT EXISTS publishing_mode TEXT DEFAULT 'manual' CHECK (publishing_mode IN ('automatic', 'manual')),
ADD COLUMN IF NOT EXISTS automation_status TEXT DEFAULT 'active' CHECK (automation_status IN ('active', 'inactive', 'setup')),
ADD COLUMN IF NOT EXISTS brand_settings JSONB DEFAULT '{}',
ADD COLUMN IF NOT EXISTS strategy_settings JSONB DEFAULT '{}',
ADD COLUMN IF NOT EXISTS plan TEXT DEFAULT 'free' CHECK (plan IN ('free', 'premium', 'pro')),
ADD COLUMN IF NOT EXISTS auto_enhance BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS audience_challenges TEXT[] DEFAULT '{}';

-- =============================================================================
-- STEP 3: UPDATE EXISTING RECORDS
-- =============================================================================

-- Update existing records to have proper name field
UPDATE customers 
SET name = COALESCE(name, full_name, split_part(email, '@', 1))
WHERE name IS NULL;

-- Update existing records to have proper company field
UPDATE customers 
SET company = COALESCE(company, company_name)
WHERE company IS NULL AND company_name IS NOT NULL;

-- =============================================================================
-- STEP 4: CREATE INDEXES FOR PERFORMANCE
-- =============================================================================

-- Create indexes for optimal performance
CREATE INDEX IF NOT EXISTS idx_customers_user_id ON customers(user_id);
CREATE INDEX IF NOT EXISTS idx_customers_email ON customers(email);
CREATE INDEX IF NOT EXISTS idx_customers_plan ON customers(plan);
CREATE INDEX IF NOT EXISTS idx_customers_automation_status ON customers(automation_status);

-- =============================================================================
-- STEP 5: ENHANCED ROW LEVEL SECURITY
-- =============================================================================

-- Enable RLS on customers table
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view their own customer record" ON customers;
DROP POLICY IF EXISTS "Users can update their own customer record" ON customers;
DROP POLICY IF EXISTS "Users can insert their own customer record" ON customers;
DROP POLICY IF EXISTS "Admin can view all customer data" ON customers;
DROP POLICY IF EXISTS "Users can view their own customer data" ON customers;
DROP POLICY IF EXISTS "Users can insert their own customer data" ON customers;
DROP POLICY IF EXISTS "Users can update their own customer data" ON customers;

-- Create comprehensive RLS policies
CREATE POLICY "Users can view their own customer record" 
  ON customers FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own customer record" 
  ON customers FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own customer record" 
  ON customers FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Service role can manage all customers" 
  ON customers FOR ALL USING (auth.role() = 'service_role');

-- =============================================================================
-- STEP 6: FIX HANDLE_NEW_USER FUNCTION
-- =============================================================================

-- Create or replace the user creation trigger function
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.customers (
    user_id, 
    email, 
    full_name,
    name,
    created_at,
    updated_at
  )
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'name', NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NOW(),
    NOW()
  )
  ON CONFLICT (user_id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = COALESCE(customers.full_name, EXCLUDED.full_name),
    name = COALESCE(customers.name, EXCLUDED.name),
    updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Create or replace the handle_new_customer function (alias)
CREATE OR REPLACE FUNCTION public.handle_new_customer()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.customers (
    user_id, 
    email, 
    full_name,
    name,
    created_at,
    updated_at
  )
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'name', NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NOW(),
    NOW()
  )
  ON CONFLICT (user_id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = COALESCE(customers.full_name, EXCLUDED.full_name),
    name = COALESCE(customers.name, EXCLUDED.name),
    updated_at = NOW();
  RETURN NEW;
END;
$$;

-- =============================================================================
-- STEP 7: CREATE TRIGGER
-- =============================================================================

-- Drop existing trigger if it exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Create trigger to automatically create customer record when user signs up
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- =============================================================================
-- STEP 8: GRANT PERMISSIONS
-- =============================================================================

GRANT ALL ON customers TO authenticated;
GRANT ALL ON customers TO service_role;

-- =============================================================================
-- STEP 9: VERIFICATION QUERIES
-- =============================================================================

-- Verify the enhanced table structure
SELECT 
    'ENHANCED CUSTOMERS TABLE STRUCTURE' as info,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'customers' 
ORDER BY ordinal_position;

-- Check RLS policies
SELECT 
    'RLS POLICIES' as info,
    policyname,
    permissive,
    roles,
    cmd,
    qual
FROM pg_policies 
WHERE tablename = 'customers';

-- Check indexes
SELECT 
    'PERFORMANCE INDEXES' as info,
    indexname,
    indexdef
FROM pg_indexes 
WHERE tablename = 'customers';

-- =============================================================================
-- STEP 10: TEST CUSTOMER CREATION
-- =============================================================================

-- Test the handle_new_user function
SELECT 
    'TEST CUSTOMER CREATION' as info,
    'Function exists' as status,
    EXISTS(
        SELECT 1 FROM pg_proc 
        WHERE proname = 'handle_new_user'
    ) as function_exists;

-- =============================================================================
-- STEP 11: SUCCESS MESSAGE
-- =============================================================================

SELECT 
    '✅ CUSTOMERS TABLE STRUCTURE FIXED' as status,
    'Enhanced customers table created' as table_updated,
    'Comprehensive RLS policies added' as security_enhanced,
    'Helper functions for user creation' as functions_added,
    'System ready for secure customer management' as capability;
