-- Simple check of processing_events table
-- Run this in your Supabase SQL Editor

-- Check if the table exists and has any data
SELECT 
  'Table Exists Check' as check_type,
  COUNT(*) as total_records
FROM processing_events;

-- Check the table structure
SELECT 
  'Table Structure' as check_type,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns 
WHERE table_name = 'processing_events'
  AND table_schema = 'public'
ORDER BY ordinal_position;

-- Check if there are any processing events at all
SELECT 
  'All Processing Events' as check_type,
  id,
  article_id,
  event_type,
  progress_percentage,
  created_at
FROM processing_events 
ORDER BY created_at DESC
LIMIT 10;

-- Check if there are any stuck articles
SELECT 
  'Stuck Articles' as check_type,
  id,
  title,
  status,
  workflow_stage,
  queued_for_generation_at,
  created_at
FROM articles 
WHERE status = 'generating'
  AND workflow_stage = 'queued_for_generation'
ORDER BY queued_for_generation_at ASC; 