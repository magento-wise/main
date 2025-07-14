-- PHASE 1: CLEAN FOREIGN KEY REFERENCES FIRST
-- Remove processing events for articles we plan to delete
DELETE FROM processing_events 
WHERE article_id IN (
  SELECT id FROM articles 
  WHERE title = 'Generated Article' 
  AND customer_id = '93785ad9-e914-42ec-953e-e355fd4f2bf2'
  AND video_id IS NOT NULL
);

-- Remove processing events for test/demo articles
DELETE FROM processing_events 
WHERE article_id IN (
  SELECT id FROM articles 
  WHERE title IN ('Test Article', 'Sample Article', 'Demo Article', 'test', 'demo')
);

-- PHASE 2: NOW CLEAN DUPLICATE ARTICLES
-- Clean duplicate articles with 'Generated Article' title using window functions
WITH duplicate_articles AS (
  SELECT id, 
         ROW_NUMBER() OVER (PARTITION BY video_id ORDER BY created_at ASC) as rn
  FROM articles 
  WHERE title = 'Generated Article' 
  AND customer_id = '93785ad9-e914-42ec-953e-e355fd4f2bf2'
  AND video_id IS NOT NULL
)
DELETE FROM articles 
WHERE id IN (
  SELECT id FROM duplicate_articles WHERE rn > 1
);

-- Clean other duplicate test/demo articles
DELETE FROM articles 
WHERE title IN ('Test Article', 'Sample Article', 'Demo Article', 'test', 'demo');