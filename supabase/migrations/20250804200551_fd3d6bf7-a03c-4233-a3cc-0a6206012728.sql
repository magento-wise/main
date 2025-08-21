-- Fix the workflow progression by properly moving articles that have content
-- and should be in awaiting_final_approval stage

-- Create a function to fix stuck workflow progression
CREATE OR REPLACE FUNCTION fix_article_workflow_progression() 
RETURNS TABLE(
  action_taken text,
  article_count integer,
  details jsonb
) 
LANGUAGE plpgsql
AS $$
DECLARE
  moved_to_approval integer := 0;
  fixed_publishing integer := 0;
  result_details jsonb;
BEGIN
  -- Move articles that have content but are stuck in wrong stages to awaiting_final_approval
  -- Only if they haven't been published yet
  UPDATE articles 
  SET 
    workflow_stage = 'awaiting_final_approval',
    full_article_generated_at = COALESCE(full_article_generated_at, NOW())
  WHERE content IS NOT NULL 
    AND LENGTH(content) > 100
    AND workflow_stage IN ('generating_full_article', 'queued_for_generation')
    AND status NOT IN ('published', 'approved', 'rejected');
    
  GET DIAGNOSTICS moved_to_approval = ROW_COUNT;
  
  -- Return first result
  RETURN QUERY SELECT 
    'moved_to_awaiting_approval'::text,
    moved_to_approval,
    jsonb_build_object(
      'articles_moved_to_approval', moved_to_approval,
      'timestamp', NOW()
    );
    
  -- Fix articles that should be in publishing but are marked as published with pending status
  UPDATE articles 
  SET 
    workflow_stage = 'awaiting_final_approval',
    status = 'pending'
  WHERE workflow_stage = 'published' 
    AND status = 'pending'
    AND published_at IS NULL;
    
  GET DIAGNOSTICS fixed_publishing = ROW_COUNT;
  
  -- Return second result
  RETURN QUERY SELECT 
    'fixed_publishing_stage'::text,
    fixed_publishing,
    jsonb_build_object(
      'articles_fixed_publishing', fixed_publishing,
      'timestamp', NOW()
    );
END;
$$;

-- Run the fix function
SELECT * FROM fix_article_workflow_progression();

-- Check the current state after fixing
SELECT 
  'AFTER_FIX' as status,
  workflow_stage,
  COUNT(*) as count,
  COUNT(*) FILTER (WHERE content IS NOT NULL AND LENGTH(content) > 100) as with_content
FROM articles 
GROUP BY workflow_stage
ORDER BY workflow_stage;