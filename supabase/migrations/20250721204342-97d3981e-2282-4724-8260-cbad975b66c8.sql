-- Create the missing trigger to automatically start article generation
-- Split into separate INSERT and UPDATE triggers to handle the OLD reference issue

-- Trigger for new articles (INSERT)
CREATE OR REPLACE TRIGGER articles_generation_trigger_insert
  AFTER INSERT ON public.articles
  FOR EACH ROW
  WHEN (NEW.workflow_stage = 'queued_for_generation')
  EXECUTE FUNCTION public.trigger_article_generation();

-- Trigger for updated articles (UPDATE) 
CREATE OR REPLACE TRIGGER articles_generation_trigger_update
  AFTER UPDATE ON public.articles
  FOR EACH ROW
  WHEN (NEW.workflow_stage = 'queued_for_generation' AND OLD.workflow_stage != 'queued_for_generation')
  EXECUTE FUNCTION public.trigger_article_generation();

-- These triggers will fire whenever:
-- 1. A new article is inserted with workflow_stage = 'queued_for_generation' 
-- 2. An existing article is updated to workflow_stage = 'queued_for_generation'
-- They will then call the edge function to generate the article content