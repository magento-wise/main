-- Fix article workflow issues
-- This migration addresses issues where articles don't progress properly through the pipeline

-- 1. Fix articles that have content but are stuck in generating_full_article
UPDATE articles 
SET 
  workflow_stage = 'awaiting_final_approval',
  status = 'ready_for_review',
  full_article_generated_at = COALESCE(full_article_generated_at, NOW())
WHERE workflow_stage = 'generating_full_article' 
  AND content IS NOT NULL 
  AND LENGTH(content) > 100;

-- 2. Fix articles that are stuck in generating_full_article without content
-- Move them back to queued_for_generation so they can be processed again
UPDATE articles 
SET 
  workflow_stage = 'queued_for_generation',
  status = 'pending'
WHERE workflow_stage = 'generating_full_article' 
  AND (content IS NULL OR content = '' OR LENGTH(content) <= 100);

-- 3. Ensure the workflow trigger is properly set up
DROP TRIGGER IF EXISTS trigger_handle_article_workflow_progression ON articles;

CREATE TRIGGER trigger_handle_article_workflow_progression
  AFTER UPDATE ON articles
  FOR EACH ROW
  EXECUTE FUNCTION handle_article_workflow_progression();

-- 4. Fix the handle_article_workflow_progression function to be more robust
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

-- 5. Create a function to check and fix workflow issues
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