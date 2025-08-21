-- Fixed version with customer_id column
-- Run this in your Supabase SQL Editor

-- First, check the table structure to confirm
SELECT 
  'Table Structure' as check_type,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns 
WHERE table_name = 'processing_events'
  AND table_schema = 'public'
ORDER BY ordinal_position;

-- Check current stuck articles
SELECT 
  'Current Stuck Articles' as check_type,
  id,
  title,
  status,
  workflow_stage,
  queued_for_generation_at,
  created_at,
  user_id
FROM articles 
WHERE status = 'generating'
  AND workflow_stage = 'queued_for_generation'
ORDER BY queued_for_generation_at ASC;

-- Get customer_id for each user
SELECT 
  'User to Customer Mapping' as check_type,
  a.id as article_id,
  a.user_id,
  c.id as customer_id,
  a.title
FROM articles a
LEFT JOIN customers c ON a.user_id = c.user_id
WHERE a.status = 'generating'
  AND a.workflow_stage = 'queued_for_generation';

-- Create processing events with customer_id
INSERT INTO processing_events (
  article_id,
  customer_id,
  event_type,
  progress_percentage,
  created_at
)
SELECT 
  a.id,
  c.id as customer_id,
  'system_restart',
  0,
  NOW()
FROM articles a
LEFT JOIN customers c ON a.user_id = c.user_id
WHERE a.status = 'generating'
  AND a.workflow_stage = 'queued_for_generation'
  AND c.id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM processing_events pe 
    WHERE pe.article_id = a.id
      AND pe.event_type = 'system_restart'
      AND pe.created_at > NOW() - INTERVAL '1 hour'
  );

-- Update all stuck articles to ensure they're in the right state
UPDATE articles 
SET 
  status = 'generating',
  workflow_stage = 'queued_for_generation',
  queued_for_generation_at = NOW()
WHERE status = 'generating'
  AND workflow_stage = 'queued_for_generation';

-- Show the results
SELECT 
  'System Restart Results' as check_type,
  COUNT(*) as articles_updated,
  COUNT(*) FILTER (WHERE status = 'generating') as generating_count,
  COUNT(*) FILTER (WHERE workflow_stage = 'queued_for_generation') as queued_count
FROM articles 
WHERE status = 'generating'
  AND workflow_stage = 'queued_for_generation';

-- Show new processing events
SELECT 
  'New Processing Events' as check_type,
  COUNT(*) as new_events,
  COUNT(*) FILTER (WHERE event_type = 'system_restart') as restart_events
FROM processing_events 
WHERE created_at > NOW() - INTERVAL '1 hour'; 