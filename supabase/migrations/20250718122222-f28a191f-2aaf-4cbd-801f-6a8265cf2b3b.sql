-- Clean up duplicate articles by keeping the oldest one in each group
-- and updating any references to point to the kept article

-- First, let's update article_previews to reference the oldest article for each video
WITH duplicate_groups AS (
  SELECT 
    video_id, 
    customer_id,
    (array_agg(id ORDER BY created_at))[1] as keep_article_id,
    array_agg(id ORDER BY created_at) as all_article_ids
  FROM articles 
  WHERE video_id IS NOT NULL 
  GROUP BY video_id, customer_id 
  HAVING COUNT(*) > 1
),
articles_to_delete AS (
  SELECT UNNEST(all_article_ids[2:]) as delete_id, keep_article_id
  FROM duplicate_groups
)
UPDATE article_previews 
SET generation_article_id = articles_to_delete.keep_article_id
FROM articles_to_delete
WHERE article_previews.generation_article_id = articles_to_delete.delete_id;

-- Update any article_banners references
WITH duplicate_groups AS (
  SELECT 
    video_id, 
    customer_id,
    (array_agg(id ORDER BY created_at))[1] as keep_article_id,
    array_agg(id ORDER BY created_at) as all_article_ids
  FROM articles 
  WHERE video_id IS NOT NULL 
  GROUP BY video_id, customer_id 
  HAVING COUNT(*) > 1
),
articles_to_delete AS (
  SELECT UNNEST(all_article_ids[2:]) as delete_id, keep_article_id
  FROM duplicate_groups
)
UPDATE article_banners 
SET article_id = articles_to_delete.keep_article_id
FROM articles_to_delete
WHERE article_banners.article_id = articles_to_delete.delete_id;

-- Update any publishing_queue references
WITH duplicate_groups AS (
  SELECT 
    video_id, 
    customer_id,
    (array_agg(id ORDER BY created_at))[1] as keep_article_id,
    array_agg(id ORDER BY created_at) as all_article_ids
  FROM articles 
  WHERE video_id IS NOT NULL 
  GROUP BY video_id, customer_id 
  HAVING COUNT(*) > 1
),
articles_to_delete AS (
  SELECT UNNEST(all_article_ids[2:]) as delete_id, keep_article_id
  FROM duplicate_groups
)
UPDATE publishing_queue 
SET article_id = articles_to_delete.keep_article_id
FROM articles_to_delete
WHERE publishing_queue.article_id = articles_to_delete.delete_id;

-- Update any processing_events references
WITH duplicate_groups AS (
  SELECT 
    video_id, 
    customer_id,
    (array_agg(id ORDER BY created_at))[1] as keep_article_id,
    array_agg(id ORDER BY created_at) as all_article_ids
  FROM articles 
  WHERE video_id IS NOT NULL 
  GROUP BY video_id, customer_id 
  HAVING COUNT(*) > 1
),
articles_to_delete AS (
  SELECT UNNEST(all_article_ids[2:]) as delete_id, keep_article_id
  FROM duplicate_groups
)
UPDATE processing_events 
SET article_id = articles_to_delete.keep_article_id
FROM articles_to_delete
WHERE processing_events.article_id = articles_to_delete.delete_id;

-- Now delete the duplicate articles (keep only the oldest one in each group)
WITH duplicate_groups AS (
  SELECT 
    video_id, 
    customer_id,
    (array_agg(id ORDER BY created_at))[1] as keep_article_id,
    array_agg(id ORDER BY created_at) as all_article_ids
  FROM articles 
  WHERE video_id IS NOT NULL 
  GROUP BY video_id, customer_id 
  HAVING COUNT(*) > 1
)
DELETE FROM articles 
WHERE id IN (
  SELECT UNNEST(all_article_ids[2:]) 
  FROM duplicate_groups
);