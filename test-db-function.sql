-- Test the approve_preview_unified function directly
-- Replace the UUID with an actual pending preview ID

SELECT public.approve_preview_unified(
  'YOUR_PREVIEW_ID_HERE'::uuid,  -- Replace with real preview ID
  'test_approval',               -- Source identifier
  'test_session_123'             -- Session ID
);

-- To find pending previews to test with:
SELECT id, suggested_title, status 
FROM article_previews 
WHERE status = 'pending' 
LIMIT 5;