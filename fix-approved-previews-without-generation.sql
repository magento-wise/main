-- Fix approved previews that don't have generation_article_id
-- This can happen if the approval process was interrupted

-- First, let's see what we're dealing with
SELECT 
  id,
  video_title,
  status,
  generation_article_id,
  approved_at,
  created_at
FROM article_previews 
WHERE status = 'approved' 
  AND generation_article_id IS NULL
ORDER BY created_at DESC;

-- Option 1: Reset approved previews without generation_article_id back to pending
-- This allows them to be approved again properly
UPDATE article_previews 
SET 
  status = 'pending',
  approved_at = NULL
WHERE status = 'approved' 
  AND generation_article_id IS NULL;

-- Option 2: Create articles for approved previews that don't have them
-- (Uncomment if you want to create articles instead of resetting)
/*
INSERT INTO articles (
  customer_id,
  preview_id,
  title,
  video_id,
  workflow_stage,
  status,
  queued_for_generation_at
)
SELECT 
  ap.customer_id,
  ap.id as preview_id,
  ap.suggested_title,
  ap.video_id,
  'queued_for_generation',
  'pending',
  NOW()
FROM article_previews ap
WHERE ap.status = 'approved' 
  AND ap.generation_article_id IS NULL;

-- Update the previews with the new article IDs
UPDATE article_previews 
SET 
  generation_article_id = a.id,
  moved_to_generation_at = NOW()
FROM articles a
WHERE article_previews.id = a.preview_id
  AND article_previews.status = 'approved'
  AND article_previews.generation_article_id IS NULL;
*/

-- Verify the fix
SELECT 
  status, 
  COUNT(*) as count 
FROM article_previews 
GROUP BY status 
ORDER BY count DESC; 