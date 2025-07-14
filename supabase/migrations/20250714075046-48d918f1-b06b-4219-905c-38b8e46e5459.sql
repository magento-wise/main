-- Fix the Hebrew article that should be in awaiting_final_approval stage
UPDATE articles 
SET workflow_stage = 'awaiting_final_approval',
    full_article_generated_at = now()
WHERE id = '1d47b5fd-a10a-4353-b699-7e791227680f' 
  AND content IS NOT NULL 
  AND workflow_stage = 'draft';