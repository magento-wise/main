-- Direct Edge Function Test
-- Attempt to invoke the process-historical-videos function directly

-- Step 1: Check if we have the necessary extensions
SELECT 'EXTENSIONS CHECK' as check_type,
       'Checking if http extension is available for edge function calls' as note;

-- Step 2: Try to create a function that calls the edge function
DO $$
BEGIN
  -- Check if http extension exists
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'http') THEN
    RAISE NOTICE 'HTTP extension is available - we can make direct calls';
  ELSE
    RAISE NOTICE 'HTTP extension not available - manual testing required';
  END IF;
END $$;

-- Step 3: Create a function to test the edge function (if http extension exists)
CREATE OR REPLACE FUNCTION test_edge_function_direct()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  response JSON;
  payload JSON;
BEGIN
  -- Create the test payload
  payload := json_build_object(
    'channel_id', 'patrickdang',
    'user_id', '65517b9b-945c-4a94-8f99-e6bc2f57f511',
    'time_range_days', 90,
    'channel_name', 'Patrick Dang',
    'debugMode', true
  );
  
  -- Try to make HTTP call to the edge function
  -- Note: This requires the http extension and proper URL
  BEGIN
    SELECT content::json INTO response
    FROM http((
      'POST',
      'https://your-project-ref.supabase.co/functions/v1/process-historical-videos',
      ARRAY[
        ('Content-Type', 'application/json')::http_header,
        ('Authorization', 'Bearer your-anon-key')::http_header
      ],
      'application/json',
      payload::text
    ));
    
    RETURN json_build_object(
      'success', true,
      'response', response,
      'note', 'Direct edge function call attempted'
    );
  EXCEPTION WHEN OTHERS THEN
    RETURN json_build_object(
      'success', false,
      'error', SQLERRM,
      'note', 'Direct call failed - manual testing required',
      'payload', payload
    );
  END;
END;
$$;

-- Step 4: Test the direct function
SELECT 'DIRECT FUNCTION TEST' as check_type,
       test_edge_function_direct() as result;

-- Step 5: Alternative approach - check if function exists in database
SELECT 'FUNCTION EXISTENCE CHECK' as check_type,
       routine_name,
       routine_type
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name LIKE '%historical%'
  OR routine_name LIKE '%process%';

-- Step 6: Show the exact payload for manual testing
SELECT 'MANUAL TEST PAYLOAD' as check_type,
       json_build_object(
         'channel_id', 'patrickdang',
         'user_id', '65517b9b-945c-4a94-8f99-e6bc2f57f511',
         'time_range_days', 90,
         'channel_name', 'Patrick Dang',
         'debugMode', true
       ) as payload_for_manual_test;
