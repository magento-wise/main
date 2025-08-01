-- Fix articles that have content but wrong workflow stage
UPDATE articles 
SET 
    workflow_stage = 'awaiting_final_approval',
    status = 'completed',
    full_article_generated_at = COALESCE(full_article_generated_at, NOW())
WHERE workflow_stage = 'generating_full_article' 
    AND content IS NOT NULL 
    AND LENGTH(content) > 100;