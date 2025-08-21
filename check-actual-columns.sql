-- Check what columns actually exist in processing_events
-- Run this in Supabase SQL Editor

-- Check all columns in processing_events
SELECT 
  'All Columns' as check_type,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns 
WHERE table_name = 'processing_events' 
  AND table_schema = 'public'
ORDER BY ordinal_position;

-- Check if specific columns exist
SELECT 
  'Column Existence' as check_type,
  EXISTS(
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'processing_events' 
      AND column_name = 'user_id'
      AND table_schema = 'public'
  ) as user_id_exists,
  EXISTS(
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'processing_events' 
      AND column_name = 'customer_id'
      AND table_schema = 'public'
  ) as customer_id_exists;

-- Check sample data (only for existing columns)
SELECT 
  'Data Check' as check_type,
  COUNT(*) as total_records
FROM processing_events; 