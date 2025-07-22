-- Fix the stuck articles by manually triggering the generation process
-- Update articles to trigger the generation process
UPDATE articles 
SET queued_for_generation_at = NOW()
WHERE workflow_stage = 'queued_for_generation' 
AND status = 'pending'
AND queued_for_generation_at < NOW() - INTERVAL '1 hour';

-- Log the issue for debugging
INSERT INTO audit_log (action, table_name, new_values, user_id) 
VALUES (
  'manual_article_generation_trigger', 
  'articles', 
  jsonb_build_object(
    'reason', 'Articles stuck in queued_for_generation',
    'count', (SELECT COUNT(*) FROM articles WHERE workflow_stage = 'queued_for_generation' AND status = 'pending'),
    'timestamp', NOW()
  ),
  NULL
);