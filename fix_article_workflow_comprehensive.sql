-- Comprehensive fix for article workflow issues
-- This script addresses multiple issues in the article generation pipeline

-- 1. First, let's check the current state of articles
DO $$
DECLARE
  stuck_count INTEGER;
  queued_count INTEGER;
  generating_count INTEGER;
  awaiting_count INTEGER;
BEGIN
  -- Count articles in different stages
  SELECT COUNT(*) INTO stuck_count FROM articles WHERE workflow_stage = 'generating_full_article' AND (content IS NULL OR content = '');
  SELECT COUNT(*) INTO queued_count FROM articles WHERE workflow_stage = 'queued_for_generation';
  SELECT COUNT(*) INTO generating_count FROM articles WHERE workflow_stage = 'generating_full_article' AND content IS NOT NULL;
  SELECT COUNT(*) INTO awaiting_count FROM articles WHERE workflow_stage = 'awaiting_final_approval';
  
  RAISE NOTICE 'Current article states: Stuck in generating: %, Queued: %, Generating with content: %, Awaiting approval: %', 
    stuck_count, queued_count, generating_count, awaiting_count;
END $$;

-- 2. Fix articles that have content but are stuck in generating_full_article
UPDATE articles 
SET 
  workflow_stage = 'awaiting_final_approval',
  status = 'ready_for_review',
  full_article_generated_at = COALESCE(full_article_generated_at, NOW())
WHERE workflow_stage = 'generating_full_article' 
  AND content IS NOT NULL 
  AND LENGTH(content) > 100;

-- 3. Fix articles that are stuck in generating_full_article without content
-- Move them back to queued_for_generation so they can be processed again
UPDATE articles 
SET 
  workflow_stage = 'queued_for_generation',
  status = 'pending'
WHERE workflow_stage = 'generating_full_article' 
  AND (content IS NULL OR content = '' OR LENGTH(content) <= 100);

-- 4. Ensure the workflow trigger is properly set up
DROP TRIGGER IF EXISTS trigger_handle_article_workflow_progression ON articles;

CREATE TRIGGER trigger_handle_article_workflow_progression
  AFTER UPDATE ON articles
  FOR EACH ROW
  EXECUTE FUNCTION handle_article_workflow_progression();

-- 5. Fix the handle_article_workflow_progression function to be more robust
CREATE OR REPLACE FUNCTION public.handle_article_workflow_progression()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
DECLARE
  user_id_var UUID;
BEGIN
  -- Get the user_id for this customer
  SELECT user_id INTO user_id_var FROM customers WHERE id = NEW.customer_id;
  
  -- Stage 1: When article content is generated, move to awaiting final approval
  IF NEW.content IS NOT NULL 
     AND LENGTH(NEW.content) > 100
     AND (OLD.content IS NULL OR OLD.content = '' OR LENGTH(OLD.content) <= 100) THEN
    
    NEW.workflow_stage := 'awaiting_final_approval';
    NEW.status := 'ready_for_review';
    NEW.full_article_generated_at := COALESCE(NEW.full_article_generated_at, NOW());
    
    -- Create notification for final approval needed
    INSERT INTO notifications (
      user_id,
      customer_id,
      type,
      title,
      message,
      data
    ) VALUES (
      user_id_var,
      NEW.customer_id,
      'final_approval',
      'Article Ready for Final Review',
      'Your article "' || COALESCE(NEW.title, 'Untitled') || '" is ready for final approval.',
      jsonb_build_object(
        'article_id', NEW.id,
        'article_title', COALESCE(NEW.title, 'Untitled'),
        'stage', 'awaiting_final_approval'
      )
    );
  END IF;
  
  -- Stage 2: When final approval is given, move to banner generation
  IF NEW.final_approval_at IS NOT NULL AND OLD.final_approval_at IS NULL THEN
    NEW.workflow_stage := 'generating_banner';
    NEW.status := 'banner_generation';
    
    -- Create notification for banner generation
    INSERT INTO notifications (
      user_id,
      customer_id,
      type,
      title,
      message,
      data
    ) VALUES (
      user_id_var,
      NEW.customer_id,
      'banner_generation',
      'Banner Generation Started',
      'Banner generation has started for your article "' || COALESCE(NEW.title, 'Untitled') || '".',
      jsonb_build_object(
        'article_id', NEW.id,
        'article_title', COALESCE(NEW.title, 'Untitled'),
        'stage', 'banner_generation'
      )
    );
  END IF;
  
  -- Stage 3: When banner is generated, move to publishing queue
  IF NEW.banner_url IS NOT NULL AND (OLD.banner_url IS NULL OR OLD.banner_url = '') THEN
    NEW.workflow_stage := 'queued_for_publishing';
    NEW.status := 'ready_for_publishing';
    
    -- Create notification for publishing
    INSERT INTO notifications (
      user_id,
      customer_id,
      type,
      title,
      message,
      data
    ) VALUES (
      user_id_var,
      NEW.customer_id,
      'publishing_ready',
      'Article Ready for Publishing',
      'Your article "' || COALESCE(NEW.title, 'Untitled') || '" is ready for publishing.',
      jsonb_build_object(
        'article_id', NEW.id,
        'article_title', COALESCE(NEW.title, 'Untitled'),
        'stage', 'queued_for_publishing'
      )
    );
  END IF;
  
  RETURN NEW;
END;
$function$;

-- 6. Create a function to manually trigger article generation for stuck articles
CREATE OR REPLACE FUNCTION public.trigger_article_generation_for_stuck_articles()
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  stuck_article RECORD;
  result_data JSONB := '[]'::jsonb;
  processed_count INTEGER := 0;
BEGIN
  -- Find articles stuck in queued_for_generation
  FOR stuck_article IN 
    SELECT 
      a.id as article_id,
      a.title,
      ap.id as preview_id,
      ap.user_id,
      c.id as customer_id
    FROM articles a
    JOIN article_previews ap ON a.preview_id = ap.id
    JOIN customers c ON a.customer_id = c.id
    WHERE a.workflow_stage = 'queued_for_generation'
      AND a.status = 'pending'
    ORDER BY a.created_at ASC
    LIMIT 10
  LOOP
    -- Call the generate-full-article function via HTTP
    -- Note: This is a placeholder - in practice, you'd need to make an HTTP call
    -- For now, we'll just update the status to trigger the generation
    UPDATE articles 
    SET workflow_stage = 'generating_full_article',
        status = 'generating'
    WHERE id = stuck_article.article_id;
    
    result_data := result_data || jsonb_build_object(
      'article_id', stuck_article.article_id,
      'preview_id', stuck_article.preview_id,
      'status', 'triggered'
    );
    
    processed_count := processed_count + 1;
  END LOOP;
  
  RETURN jsonb_build_object(
    'success', true,
    'processed_count', processed_count,
    'results', result_data
  );
END;
$$;

-- 7. Create a function to check and fix workflow issues
CREATE OR REPLACE FUNCTION public.check_and_fix_workflow_issues()
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  issues_found INTEGER := 0;
  issues_fixed INTEGER := 0;
  result_data JSONB;
BEGIN
  -- Fix 1: Articles with content but wrong workflow stage
  UPDATE articles 
  SET workflow_stage = 'awaiting_final_approval',
      status = 'ready_for_review'
  WHERE content IS NOT NULL 
    AND LENGTH(content) > 100
    AND workflow_stage NOT IN ('awaiting_final_approval', 'published');
  
  GET DIAGNOSTICS issues_fixed = ROW_COUNT;
  issues_found := issues_found + issues_fixed;
  
  -- Fix 2: Articles stuck in generating without content
  UPDATE articles 
  SET workflow_stage = 'queued_for_generation',
      status = 'pending'
  WHERE workflow_stage = 'generating_full_article'
    AND (content IS NULL OR content = '' OR LENGTH(content) <= 100);
  
  GET DIAGNOSTICS issues_fixed = ROW_COUNT;
  issues_found := issues_found + issues_fixed;
  
  -- Fix 3: Articles with final approval but wrong stage
  UPDATE articles 
  SET workflow_stage = 'generating_banner'
  WHERE final_approval_at IS NOT NULL
    AND workflow_stage NOT IN ('generating_banner', 'queued_for_publishing', 'published');
  
  GET DIAGNOSTICS issues_fixed = ROW_COUNT;
  issues_found := issues_found + issues_fixed;
  
  result_data := jsonb_build_object(
    'success', true,
    'issues_found', issues_found,
    'timestamp', NOW()
  );
  
  RETURN result_data;
END;
$$;

-- 8. Show summary of current state after fixes
SELECT 
  workflow_stage,
  status,
  COUNT(*) as count,
  AVG(LENGTH(content)) as avg_content_length
FROM articles 
GROUP BY workflow_stage, status
ORDER BY workflow_stage, status; 