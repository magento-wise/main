-- Reset any stuck articles to pending status so they can be processed again
UPDATE articles 
SET status = 'pending'
WHERE workflow_stage = 'queued_for_generation' 
  AND status IN ('generating', 'failed')
  AND created_at > NOW() - INTERVAL '24 hours';

-- Also reset any articles that might be stuck in generating_full_article without content
UPDATE articles 
SET 
  status = 'pending',
  workflow_stage = 'queued_for_generation'
WHERE workflow_stage = 'generating_full_article' 
  AND status = 'pending'
  AND (content IS NULL OR content = '')
  AND created_at > NOW() - INTERVAL '2 hours';

-- Move articles with content to awaiting_final_approval using valid enum value
UPDATE articles 
SET 
  workflow_stage = 'awaiting_final_approval',
  status = 'approved',
  full_article_generated_at = COALESCE(full_article_generated_at, NOW())
WHERE workflow_stage = 'generating_full_article' 
  AND content IS NOT NULL 
  AND LENGTH(content) > 100;