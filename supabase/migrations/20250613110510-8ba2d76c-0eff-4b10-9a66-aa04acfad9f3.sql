
-- 1. Check content_queue table status and data
SELECT video_title, status, client_id, created_at 
FROM content_queue 
ORDER BY created_at DESC;

-- 2. Reset any non-pending videos back to pending status
UPDATE content_queue 
SET 
    status = 'pending',
    error_details = NULL,
    retry_count = 0,
    processing_started_at = NULL,
    processed_at = NULL
WHERE status IN ('error', 'processing', 'completed');

-- 3. Verify SEO keywords are linked to the test client
SELECT k.keyword_text, k.keyword_type, k.is_primary 
FROM seo_keywords k
JOIN clients c ON k.customer_id = c.id 
WHERE c.email = 'yacov@ygl.co.il'
ORDER BY k.priority_order;

-- 4. Also check that the client exists and verify the relationship
SELECT c.id, c.name, c.email, c.tone, c.language_level, c.content_length
FROM clients c 
WHERE c.email = 'yacov@ygl.co.il';
