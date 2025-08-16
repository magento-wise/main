-- Check the exact structure of the articles table
-- This will show us what columns actually exist so we can fix the function properly

SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns 
WHERE table_name = 'articles' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Also check if there are any constraints
SELECT 
  constraint_name,
  constraint_type,
  column_name
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu 
  ON tc.constraint_name = kcu.constraint_name
WHERE tc.table_name = 'articles' 
AND tc.table_schema = 'public';

-- Check the current workflow_stage enum values
SELECT unnest(enum_range(NULL::workflow_stage_enum)) as workflow_stage_values;
