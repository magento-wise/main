-- Fix the trigger by calling the function directly for one test article
-- This will help verify if the edge function works and if the trigger is the problem

-- First, let's manually call the generation function by updating an article's timestamp
-- This should trigger our existing trigger to call the edge function
UPDATE articles 
SET queued_for_generation_at = NOW()
WHERE id = '3eb333ef-0556-4a1c-9eeb-84995ad890f1';

-- Also check that our trigger actually exists and is enabled
SELECT 
  tgname as trigger_name,
  tgtype,
  tgenabled,
  proname as function_name
FROM pg_trigger t
JOIN pg_proc p ON t.tgfoid = p.oid
WHERE tgname LIKE '%article%';