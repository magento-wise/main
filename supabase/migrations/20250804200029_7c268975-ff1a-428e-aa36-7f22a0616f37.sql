-- Fix stuck articles in generating_full_article stage
-- Move articles with content to awaiting_final_approval stage

-- First check current state
SELECT 
  'BEFORE UPDATE' as status,
  workflow_stage,
  COUNT(*) as count,
  COUNT(*) FILTER (WHERE content IS NOT NULL AND content != '') as with_content
FROM articles 
WHERE workflow_stage IN ('generating_full_article', 'awaiting_final_approval')
GROUP BY workflow_stage;

-- Update articles that have content but are stuck in generating_full_article
UPDATE articles 
SET 
  workflow_stage = 'awaiting_final_approval',
  full_article_generated_at = COALESCE(full_article_generated_at, NOW()),
  updated_at = NOW()
WHERE workflow_stage = 'generating_full_article' 
  AND content IS NOT NULL 
  AND content != '' 
  AND LENGTH(content) > 100;

-- Check after update
SELECT 
  'AFTER UPDATE' as status,
  workflow_stage,
  COUNT(*) as count,
  COUNT(*) FILTER (WHERE content IS NOT NULL AND content != '') as with_content
FROM articles 
WHERE workflow_stage IN ('generating_full_article', 'awaiting_final_approval')
GROUP BY workflow_stage;

-- Ensure the trigger function is working properly for future articles
-- Update the trigger to properly handle workflow progression
CREATE OR REPLACE FUNCTION public.handle_article_workflow_progression()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
DECLARE
  user_id_var UUID;
BEGIN
  -- Get the user_id for this customer
  SELECT user_id INTO user_id_var FROM public.customers WHERE id = NEW.customer_id;
  
  -- Stage 1: When article content is generated, move to awaiting final approval
  IF NEW.content IS NOT NULL AND LENGTH(NEW.content) > 100 AND 
     (OLD.content IS NULL OR OLD.content = '' OR LENGTH(OLD.content) <= 100) AND
     NEW.workflow_stage = 'generating_full_article' THEN
     
    NEW.workflow_stage := 'awaiting_final_approval';
    NEW.full_article_generated_at := COALESCE(NEW.full_article_generated_at, now());
    
    -- Create notification for final approval needed
    INSERT INTO public.notifications (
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
      'Your article "' || NEW.title || '" is ready for final approval.',
      jsonb_build_object(
        'article_id', NEW.id,
        'article_title', NEW.title,
        'stage', 'awaiting_final_approval'
      )
    );
  END IF;
  
  RETURN NEW;
END;
$function$;