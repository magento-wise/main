-- Create the missing trigger to automatically start article generation
-- This will call the trigger_article_generation function when articles are inserted or updated

CREATE OR REPLACE TRIGGER articles_generation_trigger
  AFTER INSERT OR UPDATE ON public.articles
  FOR EACH ROW
  WHEN (NEW.workflow_stage = 'queued_for_generation' AND (OLD.workflow_stage IS NULL OR OLD.workflow_stage != 'queued_for_generation'))
  EXECUTE FUNCTION public.trigger_article_generation();

-- This trigger will fire whenever:
-- 1. A new article is inserted with workflow_stage = 'queued_for_generation' 
-- 2. An existing article is updated to workflow_stage = 'queued_for_generation'
-- It will then call the edge function to generate the article content