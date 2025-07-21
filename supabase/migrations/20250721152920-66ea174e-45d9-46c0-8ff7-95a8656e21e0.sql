-- Create function to auto-delete rejected articles/previews older than 30 days
CREATE OR REPLACE FUNCTION public.cleanup_old_rejected_content()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Delete rejected articles older than 30 days
  DELETE FROM public.articles 
  WHERE status = 'rejected' 
    AND rejected_at IS NOT NULL 
    AND rejected_at < NOW() - INTERVAL '30 days';
    
  -- Delete rejected article previews older than 30 days
  DELETE FROM public.article_previews 
  WHERE status = 'rejected' 
    AND rejected_at IS NOT NULL 
    AND rejected_at < NOW() - INTERVAL '30 days';
    
  -- Log the cleanup action
  INSERT INTO public.audit_log (
    action, 
    table_name, 
    user_id, 
    new_values
  ) VALUES (
    'auto_cleanup_rejected_content',
    'articles,article_previews',
    NULL,
    jsonb_build_object(
      'cleanup_date', NOW(),
      'cutoff_date', NOW() - INTERVAL '30 days'
    )
  );
END;
$$;

-- Create scheduled job to run cleanup daily (this would typically be done via pg_cron or external scheduler)
-- For now, we'll create a trigger that runs cleanup 1% of the time when new rejected items are created
CREATE OR REPLACE FUNCTION public.trigger_cleanup_rejected_content()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  -- Only run cleanup 1% of the time to avoid performance issues
  IF random() < 0.01 THEN
    PERFORM public.cleanup_old_rejected_content();
  END IF;
  RETURN NEW;
END;
$$;

-- Add triggers to both tables for automatic cleanup
CREATE TRIGGER cleanup_rejected_articles_trigger
  AFTER UPDATE ON public.articles
  FOR EACH ROW
  WHEN (NEW.status = 'rejected' AND OLD.status != 'rejected')
  EXECUTE FUNCTION public.trigger_cleanup_rejected_content();

CREATE TRIGGER cleanup_rejected_previews_trigger
  AFTER UPDATE ON public.article_previews
  FOR EACH ROW
  WHEN (NEW.status = 'rejected' AND OLD.status != 'rejected')
  EXECUTE FUNCTION public.trigger_cleanup_rejected_content();

-- Add index for better performance on rejected_at queries
CREATE INDEX IF NOT EXISTS idx_articles_rejected_cleanup 
ON public.articles (rejected_at) 
WHERE status = 'rejected' AND rejected_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_article_previews_rejected_cleanup 
ON public.article_previews (rejected_at) 
WHERE status = 'rejected' AND rejected_at IS NOT NULL;