-- Fix Cron Functionality Issues
-- This script addresses the problems found in the cron test

-- 1. Clean up duplicate system_config records
-- Keep only the most recent one and delete duplicates
DELETE FROM public.system_config 
WHERE id NOT IN (
  SELECT MAX(id) 
  FROM public.system_config 
  GROUP BY enable_auto_monitoring, monitoring_interval_hours
);

-- 2. Ensure we have exactly one system_config record
INSERT INTO public.system_config (
  id,
  monitoring_interval_hours,
  max_concurrent_processing,
  default_content_priority,
  enable_auto_monitoring,
  last_global_check,
  base_video_delay_ms,
  extra_delay_per_5_videos_ms,
  base_batch_delay_ms,
  progressive_batch_delay_ms,
  load_based_delay_cap_ms,
  enable_manual_delay_override
) 
SELECT 
  gen_random_uuid(),
  6, -- Set to 6 hours to match cron schedule
  5,
  3,
  true,
  now(),
  1500,
  500,
  3000,
  1000,
  2000,
  false
WHERE NOT EXISTS (SELECT 1 FROM public.system_config);

-- 3. Update the monitoring interval to match cron schedule (6 hours)
UPDATE public.system_config 
SET monitoring_interval_hours = 6
WHERE monitoring_interval_hours != 6;

-- 4. Fix the customer data relationship issue
-- Ensure all youtube_channels have proper customer relationships
UPDATE public.youtube_channels 
SET customer_id = (
  SELECT c.id 
  FROM public.customers c 
  WHERE c.user_id = youtube_channels.user_id 
  LIMIT 1
)
WHERE customer_id IS NULL 
AND user_id IS NOT NULL;

-- 5. Add missing customer_id column if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'youtube_channels' 
    AND column_name = 'customer_id'
  ) THEN
    ALTER TABLE public.youtube_channels ADD COLUMN customer_id uuid REFERENCES public.customers(id);
  END IF;
END $$;

-- 6. Update the last_global_check to be more recent
UPDATE public.system_config 
SET last_global_check = now() - interval '2 hours'
WHERE last_global_check < now() - interval '1 day';

-- 7. Verify the fixes
SELECT 
  'System Config Count' as check_name,
  COUNT(*) as value
FROM public.system_config
UNION ALL
SELECT 
  'Monitoring Interval' as check_name,
  monitoring_interval_hours::text as value
FROM public.system_config
LIMIT 1
UNION ALL
SELECT 
  'Auto Monitoring Enabled' as check_name,
  enable_auto_monitoring::text as value
FROM public.system_config
LIMIT 1
UNION ALL
SELECT 
  'Channels with Customer ID' as check_name,
  COUNT(*)::text as value
FROM public.youtube_channels 
WHERE customer_id IS NOT NULL
UNION ALL
SELECT 
  'Channels without Customer ID' as check_name,
  COUNT(*)::text as value
FROM public.youtube_channels 
WHERE customer_id IS NULL;
