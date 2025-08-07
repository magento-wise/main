-- Fix ProcessingIndicator Component Issues
-- Execute this in Supabase SQL Editor

-- =============================================================================
-- STEP 1: ENSURE CUSTOMERS TABLE EXISTS
-- =============================================================================

CREATE TABLE IF NOT EXISTS customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  email TEXT,
  name TEXT,
  full_name TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================================================
-- STEP 2: CREATE CUSTOMER RECORDS FOR EXISTING USERS
-- =============================================================================

-- Insert customer records for users who don't have them
INSERT INTO customers (user_id, email, name, full_name)
SELECT 
  au.id as user_id,
  au.email,
  COALESCE(au.raw_user_meta_data->>'name', au.raw_user_meta_data->>'full_name', split_part(au.email, '@', 1)) as name,
  COALESCE(au.raw_user_meta_data->>'full_name', au.raw_user_meta_data->>'name', split_part(au.email, '@', 1)) as full_name
FROM auth.users au
WHERE NOT EXISTS (
  SELECT 1 FROM customers c WHERE c.user_id = au.id
)
ON CONFLICT (user_id) DO UPDATE SET
  email = EXCLUDED.email,
  name = COALESCE(customers.name, EXCLUDED.name),
  full_name = COALESCE(customers.full_name, EXCLUDED.full_name),
  updated_at = NOW();

-- =============================================================================
-- STEP 3: CREATE HELPER FUNCTION FOR PROCESSING ARTICLES
-- =============================================================================

CREATE OR REPLACE FUNCTION get_processing_articles(p_user_id UUID)
RETURNS TABLE (
  id UUID,
  title TEXT,
  workflow_stage TEXT,
  status TEXT,
  created_at TIMESTAMP WITH TIME ZONE,
  time_in_stage TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    a.id,
    a.title,
    a.workflow_stage,
    a.status,
    a.created_at,
    CASE 
      WHEN a.created_at IS NOT NULL THEN
        CONCAT(
          FLOOR(EXTRACT(EPOCH FROM (NOW() - a.created_at)) / 60)::TEXT, 'm ',
          (EXTRACT(EPOCH FROM (NOW() - a.created_at)) % 60)::TEXT, 's'
        )
      ELSE '0s'
    END as time_in_stage
  FROM articles a
  JOIN customers c ON a.user_id = c.id
  WHERE c.user_id = p_user_id
  AND a.workflow_stage IN ('queued_for_generation', 'generating_full_article', 'generating_banner')
  AND a.created_at >= NOW() - INTERVAL '30 minutes'
  ORDER BY a.created_at DESC;
END;
$$;

-- =============================================================================
-- STEP 4: CREATE RLS POLICIES
-- =============================================================================

-- Enable RLS on customers table
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view their own customer record" ON customers;
DROP POLICY IF EXISTS "Users can insert their own customer record" ON customers;
DROP POLICY IF EXISTS "Users can update their own customer record" ON customers;

-- Create policies
CREATE POLICY "Users can view their own customer record" ON customers
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own customer record" ON customers
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own customer record" ON customers
  FOR UPDATE USING (auth.uid() = user_id);

-- =============================================================================
-- STEP 5: GRANT PERMISSIONS
-- =============================================================================

GRANT ALL ON TABLE customers TO authenticated;
GRANT EXECUTE ON FUNCTION get_processing_articles(UUID) TO authenticated;

-- =============================================================================
-- STEP 6: VERIFICATION QUERY
-- =============================================================================

-- Check if we have customer records
SELECT 
  'CUSTOMER RECORDS STATUS' as status,
  COUNT(*) as total_customers,
  COUNT(CASE WHEN created_at >= NOW() - INTERVAL '1 hour' THEN 1 END) as recent_customers
FROM customers;

-- =============================================================================
-- STEP 7: SUCCESS MESSAGE
-- =============================================================================

SELECT 
    '🎯 PROCESSING INDICATOR FIXED' as status,
    'Created customers table and helper functions' as fix,
    'ProcessingIndicator should now work without 404 errors' as ready_status,
    'System ready for processing article monitoring' as capability;
