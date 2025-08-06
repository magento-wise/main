-- Bypass processing_events entirely - just update articles
-- Run this in Supabase SQL Editor

-- Step 1: Check current stuck articles
SELECT 
  'Current Stuck Articles' as check_type,
  COUNT(*) as count
FROM articles 
WHERE status = 'generating' 
  AND workflow_stage = 'queued_for_generation'
  AND full_article_generated_at IS NULL;

-- Step 2: Update all stuck articles to trigger generation
UPDATE articles 
SET 
  status = 'generating',
  workflow_stage = 'generating_content'
WHERE status = 'generating' 
  AND workflow_stage = 'queued_for_generation'
  AND full_article_generated_at IS NULL;

-- Step 3: Show results
SELECT 
  'Articles Updated' as check_type,
  COUNT(*) as count
FROM articles 
WHERE status = 'generating' 
  AND workflow_stage = 'generating_content';

-- Step 4: Show specific articles that were fixed
SELECT 
  'Fixed Articles' as check_type,
  id,
  title,
  status,
  workflow_stage,
  created_at
FROM articles 
WHERE status = 'generating' 
  AND workflow_stage = 'generating_content'
ORDER BY created_at DESC
LIMIT 15;

-- Step 5: Check if any articles are still stuck
SELECT 
  'Still Stuck' as check_type,
  COUNT(*) as count
FROM articles 
WHERE status = 'generating' 
  AND workflow_stage = 'queued_for_generation'
  AND full_article_generated_at IS NULL; 