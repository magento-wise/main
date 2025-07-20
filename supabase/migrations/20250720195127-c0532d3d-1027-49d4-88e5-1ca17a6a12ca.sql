-- Step 6: Reset channel statistics with correct schema (no updated_at column)
UPDATE public.youtube_channels 
SET 
  articles_generated = COALESCE((
    SELECT COUNT(*) 
    FROM public.articles a 
    WHERE a.customer_id = youtube_channels.customer_id
  ), 0);

-- Step 7: Reset processing event tracking for clean restart
DELETE FROM public.processing_events 
WHERE created_at < NOW() - INTERVAL '24 hours';

-- Step 8: Clean up any stuck article workflow stages
UPDATE public.articles 
SET workflow_stage = 'draft'
WHERE workflow_stage IN ('queued_for_generation', 'generating') 
AND created_at < NOW() - INTERVAL '2 hours';

-- Step 9: Reset any stuck article previews
UPDATE public.article_previews 
SET status = 'pending'
WHERE status = 'processing' 
AND created_at < NOW() - INTERVAL '1 hour';