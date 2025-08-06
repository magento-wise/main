-- Verify the results of the fix
-- Run this in Supabase SQL Editor

-- Check processing_events table structure
SELECT 
  'Table Structure' as check_type,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns 
WHERE table_name = 'processing_events' 
  AND table_schema = 'public'
ORDER BY ordinal_position;

-- Check if customer_id still exists
SELECT 
  'customer_id_status' as check_type,
  EXISTS(
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'processing_events' 
      AND column_name = 'customer_id'
      AND table_schema = 'public'
  ) as customer_id_exists;

-- Check if user_id exists and is NOT NULL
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

-- Check data in processing_events
SELECT 
  'Data Check' as check_type,
  COUNT(*) as total_records,
  COUNT(CASE WHEN user_id IS NOT NULL THEN 1 END) as with_user_id,
  COUNT(CASE WHEN customer_id IS NOT NULL THEN 1 END) as with_customer_id
FROM processing_events;

-- Check if we can now insert processing events
SELECT 
  'Test Insert' as check_type,
  'Ready to test' as status; 