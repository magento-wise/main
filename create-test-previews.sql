-- Create test previews for debugging empty Content Pipeline tabs
-- This will help us understand why the tabs are empty

-- First, let's check what customer_id we should use
SELECT 
  id,
  full_name,
  user_id
FROM customers 
LIMIT 5;

-- Create test previews with pending status
INSERT INTO article_previews (
  id,
  video_id,
  video_title,
  suggested_title,
  summary,
  strategic_fit,
  strategic_value,
  channel_name,
  video_duration,
  video_url,
  status,
  user_id,
  customer_id,
  created_at
) VALUES 
(
  gen_random_uuid(),
  'test_video_1',
  'Test Video 1 - Content Pipeline Debug',
  'How to Fix Empty Content Pipeline Tabs',
  'This is a test preview to debug why the Content Pipeline tabs are empty. We need to understand what data is missing.',
  'High',
  'Medium',
  'Test Channel',
  'PT10M30S',
  'https://www.youtube.com/watch?v=test_video_1',
  'pending',
  (SELECT user_id FROM customers LIMIT 1),
  (SELECT id FROM customers LIMIT 1),
  NOW()
),
(
  gen_random_uuid(),
  'test_video_2',
  'Test Video 2 - Content Pipeline Debug',
  'Understanding Content Pipeline Data Flow',
  'Another test preview to help debug the Content Pipeline. This should appear in the New Suggestions tab.',
  'Medium',
  'High',
  'Test Channel',
  'PT8M15S',
  'https://www.youtube.com/watch?v=test_video_2',
  'pending',
  (SELECT user_id FROM customers LIMIT 1),
  (SELECT id FROM customers LIMIT 1),
  NOW()
),
(
  gen_random_uuid(),
  'test_video_3',
  'Test Video 3 - Content Pipeline Debug',
  'Debugging Content Pipeline Issues',
  'Third test preview to ensure we have enough data to test the Content Pipeline tabs.',
  'Low',
  'Medium',
  'Test Channel',
  'PT12M45S',
  'https://www.youtube.com/watch?v=test_video_3',
  'pending',
  (SELECT user_id FROM customers LIMIT 1),
  (SELECT id FROM customers LIMIT 1),
  NOW()
);

-- Verify the test previews were created
SELECT 
  id,
  video_title,
  status,
  created_at,
  customer_id
FROM article_previews 
WHERE video_title LIKE '%Test Video%'
ORDER BY created_at DESC; 