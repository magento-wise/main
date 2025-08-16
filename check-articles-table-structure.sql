-- Check the actual structure of the articles table
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns 
WHERE table_name = 'articles' 
  AND table_schema = 'public'
ORDER BY ordinal_position;

-- Also check what columns are being used in the current articles
SELECT 
  id,
  customer_id,
  title,
  status,
  workflow_stage,
  created_at
FROM articles 
ORDER BY created_at DESC 
LIMIT 5;
