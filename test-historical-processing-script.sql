-- Test Historical Processing Function
-- This script will help us test the process-historical-videos function

-- Step 1: Check if we can access the function
SELECT 'FUNCTION ACCESS TEST' as check_type,
       'Testing if we can invoke the process-historical-videos function' as note;

-- Step 2: Create a test function to invoke the edge function
CREATE OR REPLACE FUNCTION test_historical_processing()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  result JSON;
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
  
  -- Try to invoke the edge function
  -- Note: This is a placeholder - actual invocation requires HTTP calls
  result := json_build_object(
    'status', 'test_created',
    'payload', payload,
    'note', 'This is a test payload. You need to manually invoke the edge function with this payload.'
  );
  
  RETURN result;
END;
$$;

-- Step 3: Test the function
SELECT 'TEST FUNCTION CREATED' as check_type,
       test_historical_processing() as result;

-- Step 4: Show the exact payload to use
SELECT 'EXACT PAYLOAD FOR MANUAL TEST' as check_type,
       json_build_object(
         'channel_id', 'patrickdang',
         'user_id', '65517b9b-945c-4a94-8f99-e6bc2f57f511',
         'time_range_days', 90,
         'channel_name', 'Patrick Dang',
         'debugMode', true
       ) as manual_test_payload;

-- Step 5: Check current state before testing
SELECT 'CURRENT STATE CHECK' as check_type,
       (SELECT COUNT(*) FROM youtube_api_keys WHERE api_key LIKE 'AIza%') as valid_api_keys,
       (SELECT COUNT(*) FROM youtube_channels WHERE channel_id = 'patrickdang') as channel_exists,
       (SELECT COUNT(*) FROM youtube_org_videos) as current_videos;

-- Step 6: Instructions for manual testing
SELECT 'MANUAL TESTING INSTRUCTIONS' as check_type,
       '1. Go to Supabase Dashboard > Edge Functions' as step1,
       '2. Find process-historical-videos function' as step2,
       '3. Click "Invoke" button' as step3,
       '4. Paste the payload from step 4' as step4,
       '5. Click "Invoke" to run the test' as step5;
