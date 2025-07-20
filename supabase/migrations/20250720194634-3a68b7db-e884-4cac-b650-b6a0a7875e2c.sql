-- Step 6: Reset channel statistics with correct column names
UPDATE public.youtube_channels 
SET 
  articles_generated = COALESCE((
    SELECT COUNT(*) 
    FROM public.articles a 
    JOIN public.customers c ON a.customer_id = c.id
    WHERE c.user_id = youtube_channels.user_id
  ), 0),
  updated_at = NOW();

-- Step 7: Reset processing event tracking for clean restart
DELETE FROM public.processing_events 
WHERE created_at < NOW() - INTERVAL '24 hours';

-- Step 8: Update system health check to enable monitoring
UPDATE public.system_config 
SET 
  enable_auto_monitoring = true,
  last_global_check = NOW(),
  updated_at = NOW()
WHERE id = (SELECT id FROM public.system_config ORDER BY id DESC LIMIT 1);

-- Step 9: Ensure there's a system config record if none exists
INSERT INTO public.system_config (
  enable_auto_monitoring,
  last_global_check,
  monitoring_interval_hours,
  default_content_priority,
  max_concurrent_processing
) 
SELECT 
  true,
  NOW(),
  1,
  50,
  5
WHERE NOT EXISTS (SELECT 1 FROM public.system_config);