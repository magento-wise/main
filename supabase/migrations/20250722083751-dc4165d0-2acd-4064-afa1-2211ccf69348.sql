-- Remove all demo/test/sample data from the database

-- Delete test article previews
DELETE FROM article_previews 
WHERE suggested_title ILIKE '%test%' 
   OR suggested_title ILIKE '%demo%' 
   OR suggested_title ILIKE '%sample%'
   OR suggested_title ILIKE '%makeup%'
   OR video_id IN ('test-video-456', 'test-video-123');

-- Delete test articles
DELETE FROM articles 
WHERE title ILIKE '%test%' 
   OR title ILIKE '%demo%' 
   OR title ILIKE '%sample%'
   OR title ILIKE '%generated article%'
   OR content ILIKE '%lorem ipsum%'
   OR content ILIKE '%placeholder%';

-- Delete test customers and related data
DELETE FROM customers 
WHERE email ILIKE '%test%' 
   OR email ILIKE '%demo%'
   OR email ILIKE '%example.com%'
   OR full_name ILIKE '%test%'
   OR full_name ILIKE '%demo%';

-- Delete test content queue items
DELETE FROM content_queue 
WHERE video_title ILIKE '%test%'
   OR video_title ILIKE '%demo%'
   OR video_title ILIKE '%sample%'
   OR channel ILIKE '%test%'
   OR client_id IN (
     SELECT id FROM customers 
     WHERE email ILIKE '%test%' OR email ILIKE '%demo%'
   );

-- Delete test/sample AI service usage
DELETE FROM ai_service_usage 
WHERE metadata->>'is_sample' = 'true' 
   OR service_name ILIKE '%sample%'
   OR service_name ILIKE '%test%'
   OR content_type = 'sample_content';

-- Delete test banner analytics
DELETE FROM banner_analytics 
WHERE generation_type = 'test'
   OR article_title ILIKE '%test%'
   OR article_title ILIKE '%demo%';

-- Delete test article banners
DELETE FROM article_banners 
WHERE banner_prompt ILIKE '%test%'
   OR banner_prompt ILIKE '%demo%';

-- Delete test processing events
DELETE FROM processing_events 
WHERE article_id IN (
   SELECT id FROM articles 
   WHERE title ILIKE '%test%' OR title ILIKE '%demo%'
);

-- Delete test notifications
DELETE FROM notifications 
WHERE message ILIKE '%test%'
   OR message ILIKE '%demo%'
   OR title ILIKE '%test%'
   OR title ILIKE '%demo%';

-- Clean up any orphaned records
DELETE FROM publishing_queue 
WHERE article_id NOT IN (SELECT id FROM articles);

DELETE FROM article_banners 
WHERE article_id NOT IN (SELECT id FROM articles);

-- Update table statistics after cleanup
ANALYZE articles;
ANALYZE article_previews;
ANALYZE customers;
ANALYZE content_queue;