-- Comprehensive check of current database state
-- Run this in Supabase SQL Editor

-- Check processing_events table structure
SELECT 
  'processing_events_structure' as check_type,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns 
WHERE table_name = 'processing_events' 
  AND table_schema = 'public'
ORDER BY ordinal_position;

-- Check if customer_id still exists and has NOT NULL constraint
SELECT 
  'customer_id_constraint' as check_type,
  EXISTS(
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'processing_events' 
      AND column_name = 'customer_id'
      AND table_schema = 'public'
  ) as customer_id_exists,
  CASE 
    WHEN EXISTS(
      SELECT 1 FROM information_schema.columns 
      WHERE table_name = 'processing_events' 
        AND column_name = 'customer_id'
        AND is_nullable = 'NO'
        AND table_schema = 'public'
    ) THEN 'NOT NULL'
    ELSE 'NULLABLE'
  END as customer_id_constraint;

-- Check user_id column
SELECT 
  'user_id_status' as check_type,
  EXISTS(
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'processing_events' 
      AND column_name = 'user_id'
      AND table_schema = 'public'
  ) as user_id_exists,
  CASE 
    WHEN EXISTS(
      SELECT 1 FROM information_schema.columns 
      WHERE table_name = 'processing_events' 
        AND column_name = 'user_id'
        AND is_nullable = 'NO'
        AND table_schema = 'public'
    ) THEN 'NOT NULL'
    ELSE 'NULLABLE'
  END as user_id_constraint;

-- Check sample data
SELECT 
  'data_check' as check_type,
  COUNT(*) as total_records,
  COUNT(CASE WHEN customer_id IS NOT NULL THEN 1 END) as with_customer_id,
  COUNT(CASE WHEN user_id IS NOT NULL THEN 1 END) as with_user_id,
  COUNT(CASE WHEN customer_id IS NULL AND user_id IS NULL THEN 1 END) as with_neither
FROM processing_events;

-- Check articles table structure
SELECT 
  'articles_structure' as check_type,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns 
WHERE table_name = 'articles' 
  AND table_schema = 'public'
  AND column_name IN ('id', 'user_id', 'customer_id')
ORDER BY ordinal_position; 