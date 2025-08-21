-- Manually trigger article generation for the specific stuck article
-- Run this in your Supabase SQL Editor

-- First, check if there are any processing events for this article
SELECT 
  'Current Processing Events' as check_type,
  COUNT(*) as event_count
FROM processing_events 
WHERE article_id = '1d08d9d6-47e7-45d8-823b-b2aebffa6e66';

-- Create a processing event to trigger generation
INSERT INTO processing_events (
  article_id,
  user_id,
  event_type,
  progress_percentage,
  created_at
)
SELECT 
  '1d08d9d6-47e7-45d8-823b-b2aebffa6e66',
  user_id,
  'manual_trigger',
  0,
  NOW()
FROM articles 
WHERE id = '1d08d9d6-47e7-45d8-823b-b2aebffa6e66'
  AND NOT EXISTS (
    SELECT 1 FROM processing_events pe 
    WHERE pe.article_id = '1d08d9d6-47e7-45d8-823b-b2aebffa6e66'
      AND pe.event_type = 'manual_trigger'
      AND pe.created_at > NOW() - INTERVAL '1 hour'
  );

-- Update the article to ensure it's in the right state
UPDATE articles 
SET 
  status = 'generating',
  workflow_stage = 'queued_for_generation',
  queued_for_generation_at = NOW()
WHERE id = '1d08d9d6-47e7-45d8-823b-b2aebffa6e66'
  AND status = 'generating'
  AND workflow_stage = 'queued_for_generation';

-- Show the updated article status
SELECT 
  'Updated Article Status' as check_type,
  id,
  title,
  status,
  workflow_stage,
  queued_for_generation_at,
  full_article_generated_at,
  content IS NOT NULL as has_content
FROM articles 
WHERE id = '1d08d9d6-47e7-45d8-823b-b2aebffa6e66';

-- Show the new processing event
SELECT 
  'New Processing Event' as check_type,
  id,
  event_type,
  progress_percentage,
  created_at,
  article_id
FROM processing_events 
WHERE article_id = '1d08d9d6-47e7-45d8-823b-b2aebffa6e66'
  AND created_at > NOW() - INTERVAL '1 hour'
ORDER BY created_at DESC; 