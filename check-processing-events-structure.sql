-- Check the actual structure of the processing_events table
-- Run this in your Supabase SQL Editor

-- Check the table structure
SELECT 
  'Table Structure' as check_type,
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns 
WHERE table_name = 'processing_events'
  AND table_schema = 'public'
ORDER BY ordinal_position;

-- Check if the table exists and has any data
SELECT 
  'Table Data Check' as check_type,
  COUNT(*) as total_records
FROM processing_events;

-- Check recent processing events (if any)
SELECT 
  'Recent Processing Events' as check_type,
  id,
  article_id,
  event_type,
  progress_percentage,
  created_at
FROM processing_events 
WHERE created_at > NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC
LIMIT 10; 