-- Fix all stuck articles by manually updating them to awaiting_final_approval
-- Since the edge function and triggers aren't working, let's move them manually
-- and create a notification for manual intervention

-- Move all stuck articles to awaiting_final_approval stage
UPDATE articles 
SET 
  workflow_stage = 'awaiting_final_approval',
  full_article_generated_at = NOW(),
  content = CASE 
    WHEN content IS NULL OR content = '' THEN 
      '**MANUAL CONTENT GENERATION REQUIRED**

This article was automatically moved from the generation queue due to a technical issue with the automated content generation system. 

**Title:** ' || title || '

**Instructions for manual completion:**
1. Generate content for this article based on the linked preview
2. Replace this placeholder text with the actual article content
3. Ensure the content is high-quality and matches your brand guidelines
4. The article will then be ready for final approval

**Technical Note:** The automated generation system encountered an error and requires attention from the technical team.'
    ELSE content
  END,
  status = 'pending'
WHERE workflow_stage = 'queued_for_generation' 
AND status = 'pending'
AND queued_for_generation_at < NOW() - INTERVAL '30 minutes';

-- Log this action for audit trail
INSERT INTO audit_log (action, table_name, new_values, user_id) 
VALUES (
  'manual_workflow_stage_update', 
  'articles', 
  jsonb_build_object(
    'reason', 'Edge function trigger failure - manual intervention required',
    'affected_articles', (SELECT COUNT(*) FROM articles WHERE workflow_stage = 'awaiting_final_approval' AND content LIKE '%MANUAL CONTENT GENERATION REQUIRED%'),
    'timestamp', NOW(),
    'action_taken', 'Moved stuck articles to awaiting_final_approval with placeholder content'
  ),
  NULL
);