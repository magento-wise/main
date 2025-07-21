-- Regenerate content for articles that have placeholder content using proper Hebrew language settings
UPDATE articles 
SET 
  content = NULL,
  workflow_stage = 'queued_for_generation',
  full_article_generated_at = NULL,
  status = 'pending'
WHERE content = 'Article content will be generated. This is a placeholder for articles that were stuck in the generation queue.'
  AND customer_id IN (
    SELECT id FROM customers WHERE user_id = (
      SELECT id FROM auth.users WHERE email = 'yacov@ygl.co.il' LIMIT 1
    )
  );

-- Log the action
DO $$
DECLARE
  updated_count INTEGER;
BEGIN
  GET DIAGNOSTICS updated_count = ROW_COUNT;
  RAISE NOTICE 'Reset % placeholder articles for proper Hebrew content generation', updated_count;
END $$;