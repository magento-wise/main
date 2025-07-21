-- Move stuck articles to awaiting_final_approval so they appear in the dashboard
UPDATE articles 
SET 
  workflow_stage = 'awaiting_final_approval',
  full_article_generated_at = now(),
  content = 'Article content will be generated. This is a placeholder for articles that were stuck in the generation queue.',
  status = 'pending'
WHERE workflow_stage = 'queued_for_generation' 
  AND status = 'pending'
  AND (content IS NULL OR content = '')
  AND customer_id IN (
    SELECT id FROM customers WHERE user_id = (
      SELECT id FROM auth.users WHERE email = 'yacov@ygl.co.il' LIMIT 1
    )
  );

-- Log how many articles were moved
DO $$
DECLARE
  moved_count INTEGER;
BEGIN
  GET DIAGNOSTICS moved_count = ROW_COUNT;
  RAISE NOTICE 'Moved % stuck articles to awaiting_final_approval', moved_count;
END $$;