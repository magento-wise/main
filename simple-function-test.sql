-- Simple test to check which approval function works
-- Run this in your Supabase SQL Editor

-- First, find a recent pending preview
SELECT 
  'Available Preview for Testing' as test_type,
  id,
  suggested_title,
  status,
  created_at
FROM article_previews 
WHERE status = 'pending'
  AND created_at > NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC
LIMIT 1;

-- If you get a preview ID above, replace 'TEST_PREVIEW_ID' with that ID
-- and run these tests one by one:

-- Test 1: approve_preview_safely
-- SELECT approve_preview_safely('TEST_PREVIEW_ID');

-- Test 2: approve_preview_standalone  
-- SELECT approve_preview_standalone('TEST_PREVIEW_ID');

-- Test 3: approve_preview_unified
-- SELECT approve_preview_unified('TEST_PREVIEW_ID');

-- Test 4: manual_approve_preview
-- SELECT manual_approve_preview('TEST_PREVIEW_ID');

-- Check recent articles to see if any were approved
SELECT 
  'Recent Articles' as test_type,
  id,
  suggested_title,
  status,
  created_at,
  approved_at
FROM article_previews 
WHERE created_at > NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC
LIMIT 10; 