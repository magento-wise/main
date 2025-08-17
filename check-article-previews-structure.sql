-- Check the structure of article_previews table
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns 
WHERE table_name = 'article_previews'
ORDER BY ordinal_position;

-- Check sample data to understand the structure
SELECT 
  video_id,
  suggested_title,
  summary,
  strategic_value,
  user_id,
  customer_id,
  status,
  created_at
FROM article_previews 
LIMIT 5;
