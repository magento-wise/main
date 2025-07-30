-- Create comprehensive test data for Content Pipeline
-- This will help us test all the tabs and functionality

-- First, let's check if we have any customers
SELECT 
  id,
  full_name,
  user_id,
  created_at
FROM customers 
LIMIT 5;

-- Create a test customer if none exist
INSERT INTO customers (
  id,
  full_name,
  email,
  user_id,
  created_at
) VALUES (
  gen_random_uuid(),
  'Test Customer',
  'test@example.com',
  gen_random_uuid(),
  NOW()
) ON CONFLICT DO NOTHING;

-- Get the customer ID for our test data
WITH test_customer AS (
  SELECT id, user_id FROM customers LIMIT 1
)
-- Create test article previews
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
) 
SELECT 
  gen_random_uuid(),
  'test_video_' || generate_series(1, 5),
  'Test Video ' || generate_series(1, 5) || ' - Content Pipeline Test',
  'How to Test Content Pipeline ' || generate_series(1, 5),
  'This is test preview ' || generate_series(1, 5) || ' for testing the Content Pipeline tabs. This should appear in the New Suggestions tab.',
  CASE (generate_series(1, 5) % 3) 
    WHEN 0 THEN 'High'
    WHEN 1 THEN 'Medium'
    ELSE 'Low'
  END,
  CASE (generate_series(1, 5) % 3)
    WHEN 0 THEN 'High'
    WHEN 1 THEN 'Medium'
    ELSE 'Low'
  END,
  'Test Channel ' || generate_series(1, 5),
  'PT' || (10 + (generate_series(1, 5) % 10)) || 'M' || (30 + (generate_series(1, 5) % 30)) || 'S',
  'https://www.youtube.com/watch?v=test_video_' || generate_series(1, 5),
  'pending',
  tc.user_id,
  tc.id,
  NOW() - (generate_series(1, 5) * interval '1 hour')
FROM test_customer tc;

-- Create some approved previews that should move to articles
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
  approved_at,
  created_at
) 
SELECT 
  gen_random_uuid(),
  'approved_video_' || generate_series(1, 3),
  'Approved Video ' || generate_series(1, 3) || ' - Content Pipeline Test',
  'Approved Article ' || generate_series(1, 3),
  'This is an approved preview ' || generate_series(1, 3) || ' that should have generated articles.',
  'High',
  'High',
  'Approved Channel ' || generate_series(1, 3),
  'PT12M30S',
  'https://www.youtube.com/watch?v=approved_video_' || generate_series(1, 3),
  'approved',
  tc.user_id,
  tc.id,
  NOW() - (generate_series(1, 3) * interval '30 minutes'),
  NOW() - (generate_series(1, 3) * interval '2 hours')
FROM test_customer tc;

-- Create test articles for different stages
INSERT INTO articles (
  id,
  customer_id,
  title,
  content,
  workflow_stage,
  status,
  created_at,
  queued_for_generation_at
) 
SELECT 
  gen_random_uuid(),
  tc.id,
  'Test Article ' || generate_series(1, 4),
  CASE 
    WHEN generate_series(1, 4) = 1 THEN 'This is a test article in queued_for_generation stage.'
    WHEN generate_series(1, 4) = 2 THEN 'This is a test article in awaiting_final_approval stage.'
    WHEN generate_series(1, 4) = 3 THEN 'This is a test article in queued_for_publishing stage.'
    ELSE 'This is a test article in published stage.'
  END,
  CASE generate_series(1, 4)
    WHEN 1 THEN 'queued_for_generation'
    WHEN 2 THEN 'awaiting_final_approval'
    WHEN 3 THEN 'queued_for_publishing'
    ELSE 'published'
  END,
  CASE generate_series(1, 4)
    WHEN 1 THEN 'pending'
    WHEN 2 THEN 'pending'
    WHEN 3 THEN 'pending'
    ELSE 'published'
  END,
  NOW() - (generate_series(1, 4) * interval '1 hour'),
  CASE 
    WHEN generate_series(1, 4) = 1 THEN NOW() - interval '30 minutes'
    ELSE NULL
  END
FROM test_customer tc;

-- Verify our test data
SELECT 'Article Previews' as table_name, COUNT(*) as count FROM article_previews
UNION ALL
SELECT 'Articles' as table_name, COUNT(*) as count FROM articles
UNION ALL
SELECT 'Customers' as table_name, COUNT(*) as count FROM customers;

-- Show preview status counts
SELECT 
  status, 
  COUNT(*) as count 
FROM article_previews 
GROUP BY status 
ORDER BY count DESC;

-- Show article workflow stage counts
SELECT 
  workflow_stage, 
  COUNT(*) as count 
FROM articles 
GROUP BY workflow_stage 
ORDER BY count DESC; 