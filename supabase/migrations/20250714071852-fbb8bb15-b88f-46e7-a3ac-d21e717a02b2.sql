-- Fix the existing cybersecurity article that's stuck in draft stage
UPDATE articles 
SET 
  workflow_stage = 'awaiting_final_approval',
  full_article_generated_at = now()
WHERE 
  id = 'fe451e0c-8af3-4f02-8532-5f23b4e137cb'
  AND workflow_stage = 'draft'
  AND content IS NOT NULL;