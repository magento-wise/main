-- Check articles table structure
SELECT 
  column_name, 
  data_type, 
  is_nullable, 
  column_default
FROM information_schema.columns 
WHERE table_name = 'articles' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Check article_previews table structure
SELECT 
  column_name, 
  data_type, 
  is_nullable, 
  column_default
FROM information_schema.columns 
WHERE table_name = 'article_previews' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Check if there are any articles for the user
SELECT COUNT(*) as total_articles FROM articles WHERE user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511';

-- Check if there are any article_previews for the user
SELECT COUNT(*) as total_previews FROM article_previews WHERE user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511';

-- Sample articles data
SELECT id, title, status, workflow_stage, created_at FROM articles WHERE user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511' LIMIT 5;

-- Sample article_previews data
SELECT id, video_id, suggested_title, status, created_at FROM article_previews WHERE user_id = '65517b9b-945c-4a94-8f99-e6bc2f57f511' LIMIT 5;
