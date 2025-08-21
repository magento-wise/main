-- Simple article generation trigger
-- Run this in your Supabase SQL Editor

-- First, check the stuck articles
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

-- Update all stuck articles to trigger generation
UPDATE articles 
SET 
  status = 'generating',
  workflow_stage = 'queued_for_generation',
  queued_for_generation_at = NOW()
WHERE status = 'generating'
  AND workflow_stage = 'queued_for_generation';

-- Show the updated articles
SELECT 
  'Updated Articles' as check_type,
  id,
  title,
  status,
  workflow_stage,
  queued_for_generation_at,
  created_at
FROM articles 
WHERE status = 'generating'
  AND workflow_stage = 'queued_for_generation'
  AND queued_for_generation_at > NOW() - INTERVAL '1 hour'
ORDER BY queued_for_generation_at DESC;

-- Check if there are any articles that need to be processed
SELECT 
  'Articles Ready for Processing' as check_type,
  COUNT(*) as total_ready,
  COUNT(*) FILTER (WHERE queued_for_generation_at > NOW() - INTERVAL '1 hour') as recently_updated
FROM articles 
WHERE status = 'generating'
  AND workflow_stage = 'queued_for_generation'; 