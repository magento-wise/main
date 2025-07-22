-- Test function to debug the customers table access issue
CREATE OR REPLACE FUNCTION public.test_customers_access()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  customer_count INTEGER;
  test_customer RECORD;
BEGIN
  -- Test basic count
  SELECT COUNT(*) INTO customer_count FROM customers;
  
  -- Test specific query like in the approval function
  SELECT * INTO test_customer FROM customers WHERE user_id = auth.uid() LIMIT 1;
  
  RETURN jsonb_build_object(
    'customer_count', customer_count,
    'auth_uid', auth.uid(),
    'test_customer_found', test_customer.id IS NOT NULL,
    'search_path_current', current_setting('search_path')
  );
END;
$$;