-- Verify if articles were fixed
-- Run this in Supabase SQL Editor

-- Check overall article status
SELECT 
  status,
  workflow_stage,
  COUNT(*) as count
FROM articles 
GROUP BY status, workflow_stage
ORDER BY status, workflow_stage;

-- Check specific stuck articles
SELECT 
  id,
  title,
  status,
  workflow_stage,
  CASE 
    WHEN status = 'generating' AND workflow_stage = 'generating_content' THEN 'FIXED'
    WHEN status = 'generating' AND workflow_stage = 'queued_for_generation' THEN 'STILL STUCK'
    ELSE 'OTHER'
  END as status_check
FROM articles 
WHERE id IN (
  'f6973170-7339-43b8-8147-ecb34715f6c3',
  '98ece9dc-f6ba-4427-b987-54e09b1c1cfd',
  '203a645b-9ee3-453a-ab07-c7aa66fd43af',
  '21251e2a-0998-4492-9b36-cefe45789cde',
  '897f1050-ae56-400d-9e46-86637b14a1ba',
  '28848d72-61e5-4aae-9bae-9cbe193154b9',
  '42f58167-2f68-4a3f-891d-5cfdcf48df68',
  '24525cf0-5c4c-4d97-83d7-76181e5c26a2',
  'd23c957d-f47a-4e51-b6e1-d26b56bf2b1c',
  'ab2d860e-c2ac-4015-b2b7-d01bc36ff00c',
  'ca502d4a-2be5-4e08-95ff-fc3a6f866529',
  '1d08d9d6-47e7-45d8-823b-b2aebffa6e66',
  'd6747f30-eecf-4ef5-b72d-be965127a459',
  '30529b37-411a-4ce6-b129-6ccd2e9ba058',
  '6eec77c8-7926-4ba5-9584-b50e507f15c6',
  'b1cbb6d0-59a6-4a2a-95d8-add6bfba0628'
)
ORDER BY created_at DESC;

-- Check processing events
SELECT 
  event_type,
  COUNT(*) as count
FROM processing_events 
WHERE created_at >= NOW() - INTERVAL '10 minutes'
GROUP BY event_type
ORDER BY count DESC;

-- Check if any articles are still stuck
SELECT 
  'Still Stuck Articles' as status,
  COUNT(*) as count
FROM articles 
WHERE status = 'generating' 
  AND workflow_stage = 'queued_for_generation'
  AND full_article_generated_at IS NULL; 