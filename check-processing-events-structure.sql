-- Check the current structure of processing_events table
-- Run this in Supabase SQL Editor

-- Check table structure
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns 
WHERE table_name = 'processing_events' 
  AND table_schema = 'public'
ORDER BY ordinal_position;

-- Check if customer_id column exists
SELECT 
  'customer_id_exists' as check_type,
  EXISTS(
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'processing_events' 
      AND column_name = 'customer_id'
      AND table_schema = 'public'
  ) as exists;

-- Check if user_id column exists
SELECT 
  'user_id_exists' as check_type,
  EXISTS(
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'processing_events' 
      AND column_name = 'user_id'
      AND table_schema = 'public'
  ) as exists;

-- Check sample data
SELECT 
  'sample_data' as check_type,
  COUNT(*) as total_records,
  COUNT(CASE WHEN customer_id IS NOT NULL THEN 1 END) as with_customer_id,
  COUNT(CASE WHEN user_id IS NOT NULL THEN 1 END) as with_user_id
FROM processing_events; 