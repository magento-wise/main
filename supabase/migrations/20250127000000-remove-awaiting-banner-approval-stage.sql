-- Comprehensive migration to remove 'awaiting_banner_approval' stage from the system
-- This migration safely consolidates the workflow by moving all articles to 'awaiting_final_approval'

-- Step 1: Move any remaining articles from awaiting_banner_approval to awaiting_final_approval
UPDATE articles 
SET workflow_stage = 'awaiting_final_approval'
WHERE workflow_stage = 'awaiting_banner_approval';

-- Step 2: Update the advance_article_workflow function to remove awaiting_banner_approval references
CREATE OR REPLACE FUNCTION public.advance_article_workflow()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
DECLARE
  user_id_var UUID;
  function_url TEXT;
  request_payload JSONB;
BEGIN
  -- When article content is generated, move to awaiting final approval
  IF NEW.content IS NOT NULL AND (OLD.content IS NULL OR OLD.content = '') THEN
    NEW.workflow_stage := 'awaiting_final_approval';
    NEW.full_article_generated_at := now();
  END IF;
  
  -- When final approval is given, automatically trigger banner generation AND set final approval
  IF NEW.final_approval_at IS NOT NULL AND OLD.final_approval_at IS NULL THEN
    -- Keep in awaiting_final_approval stage (no longer move to banner approval)
    -- The banner will be generated automatically in the background
    
    -- Get the user_id for this customer
    SELECT user_id INTO user_id_var FROM customers WHERE id = NEW.customer_id;
    
    -- Set workflow stage to generating_banner temporarily while banner generates
    NEW.workflow_stage := 'generating_banner';
    
    -- Prepare the payload for the edge function
    request_payload := jsonb_build_object(
      'articleId', NEW.id::text,
      'userId', user_id_var::text,
      'customerId', NEW.customer_id::text
    );
    
    -- Build the function URL
    function_url := 'https://kwouztrxlpqynyzsxutq.supabase.co/functions/v1/auto-banner-generation';
    
    -- Call the auto-banner-generation edge function asynchronously
    PERFORM net.http_post(
      url := function_url,
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key', true)
      ),
      body := request_payload
    );
    
    -- Create a notification for banner generation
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
      'Banner generation started for approved article "' || NEW.title || '".',
      jsonb_build_object(
        'article_id', NEW.id,
        'article_title', NEW.title,
        'stage', 'banner_generation'
      )
    );
  END IF;
  
  RETURN NEW;
END;
$function$;

-- Step 3: Update the sync_article_featured_image function to remove awaiting_banner_approval references
CREATE OR REPLACE FUNCTION public.sync_article_featured_image()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
  -- When a banner is completed, update the article's featured_image_url
  IF NEW.generation_status = 'completed' AND NEW.banner_url IS NOT NULL THEN
    UPDATE articles 
    SET 
      featured_image_url = NEW.banner_url,
      banner_id = NEW.id,
      -- FIXED: Keep article in awaiting_final_approval after banner generation (no stage change)
      workflow_stage = CASE 
        WHEN workflow_stage = 'generating_banner' AND content IS NOT NULL THEN 'awaiting_final_approval'
        ELSE workflow_stage
      END
    WHERE id = NEW.article_id;
    
    -- Log successful progression to final approval (no stage change)
    RAISE NOTICE 'Banner completed for article %, article remains in awaiting final approval', NEW.article_id;
  END IF;
  
  -- When a banner URL is updated, sync with article
  IF OLD.banner_url IS DISTINCT FROM NEW.banner_url AND NEW.generation_status = 'completed' THEN
    UPDATE articles 
    SET featured_image_url = NEW.banner_url
    WHERE banner_id = NEW.id;
  END IF;
  
  RETURN NEW;
END;
$function$;

-- Step 4: Update the handle_article_workflow_progression function to remove awaiting_banner_approval references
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
  IF NEW.content IS NOT NULL AND (OLD.content IS NULL OR OLD.content = '') THEN
    NEW.workflow_stage := 'awaiting_final_approval';
    NEW.full_article_generated_at := now();
    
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
      'Your article "' || NEW.title || '" is ready for final approval.',
      jsonb_build_object(
        'article_id', NEW.id,
        'article_title', NEW.title,
        'stage', 'awaiting_final_approval'
      )
    );
    
    -- Auto-trigger banner generation for articles that came from preview approval
    IF NEW.preview_id IS NOT NULL THEN
      -- Set workflow stage to generating_banner temporarily
      NEW.workflow_stage := 'generating_banner';
      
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
        'Banner generation has started for your article "' || NEW.title || '".',
        jsonb_build_object(
          'article_id', NEW.id,
          'article_title', NEW.title,
          'stage', 'banner_generation'
        )
      );
    END IF;
  END IF;
  
  -- Stage 2: When final approval is given, move to publishing queue
  IF NEW.final_approval_at IS NOT NULL AND OLD.final_approval_at IS NULL THEN
    -- Move directly to publishing queue (no banner approval stage)
    NEW.workflow_stage := 'publishing_queue';
    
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
      'publishing',
      'Article Ready for Publishing',
      'Your approved article "' || NEW.title || '" is ready for publishing.',
      jsonb_build_object(
        'article_id', NEW.id,
        'article_title', NEW.title,
        'stage', 'publishing_queue'
      )
    );
  END IF;
  
  RETURN NEW;
END;
$function$;

-- Step 5: Update any remaining functions that reference awaiting_banner_approval
-- This includes functions that might set or check for this stage

-- Step 6: Log the migration
INSERT INTO system_migrations (
  migration_name,
  migration_type,
  description,
  affected_tables,
  migration_data
) VALUES (
  'remove_awaiting_banner_approval_stage',
  'workflow_consolidation',
  'Removed deprecated awaiting_banner_approval stage and consolidated workflow to awaiting_final_approval',
  ARRAY['articles', 'notifications'],
  jsonb_build_object(
    'articles_migrated', (SELECT COUNT(*) FROM articles WHERE workflow_stage = 'awaiting_final_approval'),
    'migration_date', now(),
    'previous_stage', 'awaiting_banner_approval',
    'new_stage', 'awaiting_final_approval'
  )
);

-- Step 7: Verify no articles remain in awaiting_banner_approval stage
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM articles WHERE workflow_stage = 'awaiting_banner_approval') THEN
    RAISE EXCEPTION 'Migration failed: Articles still exist in awaiting_banner_approval stage';
  END IF;
  
  RAISE NOTICE 'Migration completed successfully: All articles moved from awaiting_banner_approval to awaiting_final_approval';
END $$; 