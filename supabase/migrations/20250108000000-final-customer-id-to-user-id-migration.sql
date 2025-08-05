-- Final Customer ID to User ID Migration
-- This migration completes the transition from customer_id to user_id
-- Date: 2025-01-08
-- Purpose: Complete the systematic migration and remove customer_id columns

-- Step 1: Ensure all tables have user_id columns
-- Add user_id to any tables that might still be missing it

-- Add user_id to user_prompt_overrides if not exists
ALTER TABLE public.user_prompt_overrides 
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

-- Add user_id to user_banner_settings if not exists
ALTER TABLE public.user_banner_settings 
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

-- Add user_id to banner_generation_prompts if not exists
ALTER TABLE public.banner_generation_prompts 
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

-- Add user_id to banner_analytics if not exists
ALTER TABLE public.banner_analytics 
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

-- Add user_id to processing_events if not exists
ALTER TABLE public.processing_events 
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

-- Add user_id to channel_preferences if not exists
ALTER TABLE public.channel_preferences 
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

-- Add user_id to historical_processing_log if not exists
ALTER TABLE public.historical_processing_log 
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

-- Step 2: Populate user_id from customers table for any remaining records
-- This ensures all records have user_id populated

-- Populate user_prompt_overrides.user_id
UPDATE public.user_prompt_overrides 
SET user_id = (
  SELECT c.user_id 
  FROM public.customers c 
  WHERE c.id = user_prompt_overrides.customer_id
  LIMIT 1
)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

-- Populate user_banner_settings.user_id
UPDATE public.user_banner_settings 
SET user_id = (
  SELECT c.user_id 
  FROM public.customers c 
  WHERE c.id = user_banner_settings.customer_id
  LIMIT 1
)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

-- Populate banner_generation_prompts.user_id
UPDATE public.banner_generation_prompts 
SET user_id = (
  SELECT c.user_id 
  FROM public.customers c 
  WHERE c.id = banner_generation_prompts.customer_id
  LIMIT 1
)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

-- Populate banner_analytics.user_id
UPDATE public.banner_analytics 
SET user_id = (
  SELECT c.user_id 
  FROM public.customers c 
  WHERE c.id = banner_analytics.customer_id
  LIMIT 1
)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

-- Populate processing_events.user_id
UPDATE public.processing_events 
SET user_id = (
  SELECT c.user_id 
  FROM public.customers c 
  WHERE c.id = processing_events.customer_id
  LIMIT 1
)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

-- Populate channel_preferences.user_id
UPDATE public.channel_preferences 
SET user_id = (
  SELECT c.user_id 
  FROM public.customers c 
  WHERE c.id = channel_preferences.customer_id
  LIMIT 1
)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

-- Populate historical_processing_log.user_id
UPDATE public.historical_processing_log 
SET user_id = (
  SELECT c.user_id 
  FROM public.customers c 
  WHERE c.id = historical_processing_log.customer_id
  LIMIT 1
)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

-- Step 3: Make user_id NOT NULL for all tables
-- This ensures data integrity

ALTER TABLE public.user_prompt_overrides 
ALTER COLUMN user_id SET NOT NULL;

ALTER TABLE public.user_banner_settings 
ALTER COLUMN user_id SET NOT NULL;

ALTER TABLE public.banner_generation_prompts 
ALTER COLUMN user_id SET NOT NULL;

ALTER TABLE public.banner_analytics 
ALTER COLUMN user_id SET NOT NULL;

ALTER TABLE public.processing_events 
ALTER COLUMN user_id SET NOT NULL;

ALTER TABLE public.channel_preferences 
ALTER COLUMN user_id SET NOT NULL;

ALTER TABLE public.historical_processing_log 
ALTER COLUMN user_id SET NOT NULL;

-- Step 4: Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_user_prompt_overrides_user_id ON public.user_prompt_overrides(user_id);
CREATE INDEX IF NOT EXISTS idx_user_banner_settings_user_id ON public.user_banner_settings(user_id);
CREATE INDEX IF NOT EXISTS idx_banner_generation_prompts_user_id ON public.banner_generation_prompts(user_id);
CREATE INDEX IF NOT EXISTS idx_banner_analytics_user_id ON public.banner_analytics(user_id);
CREATE INDEX IF NOT EXISTS idx_processing_events_user_id ON public.processing_events(user_id);
CREATE INDEX IF NOT EXISTS idx_channel_preferences_user_id ON public.channel_preferences(user_id);
CREATE INDEX IF NOT EXISTS idx_historical_processing_log_user_id ON public.historical_processing_log(user_id);

-- Step 5: Update RLS policies to use user_id
-- User prompt overrides policies
DROP POLICY IF EXISTS "Users can view their own prompt overrides" ON public.user_prompt_overrides;
DROP POLICY IF EXISTS "Users can create their own prompt overrides" ON public.user_prompt_overrides;
DROP POLICY IF EXISTS "Users can update their own prompt overrides" ON public.user_prompt_overrides;
DROP POLICY IF EXISTS "Users can delete their own prompt overrides" ON public.user_prompt_overrides;

CREATE POLICY "Users can view their own prompt overrides" 
  ON public.user_prompt_overrides FOR SELECT 
  USING (user_id = auth.uid());

CREATE POLICY "Users can create their own prompt overrides" 
  ON public.user_prompt_overrides FOR INSERT 
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own prompt overrides" 
  ON public.user_prompt_overrides FOR UPDATE 
  USING (user_id = auth.uid());

CREATE POLICY "Users can delete their own prompt overrides" 
  ON public.user_prompt_overrides FOR DELETE 
  USING (user_id = auth.uid());

-- User banner settings policies
DROP POLICY IF EXISTS "Users can view their own banner settings" ON public.user_banner_settings;
DROP POLICY IF EXISTS "Users can create their own banner settings" ON public.user_banner_settings;
DROP POLICY IF EXISTS "Users can update their own banner settings" ON public.user_banner_settings;
DROP POLICY IF EXISTS "Users can delete their own banner settings" ON public.user_banner_settings;

CREATE POLICY "Users can view their own banner settings" 
  ON public.user_banner_settings FOR SELECT 
  USING (user_id = auth.uid());

CREATE POLICY "Users can create their own banner settings" 
  ON public.user_banner_settings FOR INSERT 
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own banner settings" 
  ON public.user_banner_settings FOR UPDATE 
  USING (user_id = auth.uid());

CREATE POLICY "Users can delete their own banner settings" 
  ON public.user_banner_settings FOR DELETE 
  USING (user_id = auth.uid());

-- Banner generation prompts policies
DROP POLICY IF EXISTS "Users can view their own banner prompts" ON public.banner_generation_prompts;
DROP POLICY IF EXISTS "Users can create their own banner prompts" ON public.banner_generation_prompts;
DROP POLICY IF EXISTS "Users can update their own banner prompts" ON public.banner_generation_prompts;
DROP POLICY IF EXISTS "Users can delete their own banner prompts" ON public.banner_generation_prompts;

CREATE POLICY "Users can view their own banner prompts" 
  ON public.banner_generation_prompts FOR SELECT 
  USING (user_id = auth.uid());

CREATE POLICY "Users can create their own banner prompts" 
  ON public.banner_generation_prompts FOR INSERT 
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own banner prompts" 
  ON public.banner_generation_prompts FOR UPDATE 
  USING (user_id = auth.uid());

CREATE POLICY "Users can delete their own banner prompts" 
  ON public.banner_generation_prompts FOR DELETE 
  USING (user_id = auth.uid());

-- Banner analytics policies
DROP POLICY IF EXISTS "Users can view their own banner analytics" ON public.banner_analytics;
DROP POLICY IF EXISTS "Users can create their own banner analytics" ON public.banner_analytics;
DROP POLICY IF EXISTS "Users can update their own banner analytics" ON public.banner_analytics;
DROP POLICY IF EXISTS "Users can delete their own banner analytics" ON public.banner_analytics;

CREATE POLICY "Users can view their own banner analytics" 
  ON public.banner_analytics FOR SELECT 
  USING (user_id = auth.uid());

CREATE POLICY "Users can create their own banner analytics" 
  ON public.banner_analytics FOR INSERT 
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own banner analytics" 
  ON public.banner_analytics FOR UPDATE 
  USING (user_id = auth.uid());

CREATE POLICY "Users can delete their own banner analytics" 
  ON public.banner_analytics FOR DELETE 
  USING (user_id = auth.uid());

-- Processing events policies
DROP POLICY IF EXISTS "Users can view their own processing events" ON public.processing_events;
DROP POLICY IF EXISTS "Users can create their own processing events" ON public.processing_events;
DROP POLICY IF EXISTS "Users can update their own processing events" ON public.processing_events;
DROP POLICY IF EXISTS "Users can delete their own processing events" ON public.processing_events;

CREATE POLICY "Users can view their own processing events" 
  ON public.processing_events FOR SELECT 
  USING (user_id = auth.uid());

CREATE POLICY "Users can create their own processing events" 
  ON public.processing_events FOR INSERT 
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own processing events" 
  ON public.processing_events FOR UPDATE 
  USING (user_id = auth.uid());

CREATE POLICY "Users can delete their own processing events" 
  ON public.processing_events FOR DELETE 
  USING (user_id = auth.uid());

-- Channel preferences policies
DROP POLICY IF EXISTS "Users can view their own channel preferences" ON public.channel_preferences;
DROP POLICY IF EXISTS "Users can create their own channel preferences" ON public.channel_preferences;
DROP POLICY IF EXISTS "Users can update their own channel preferences" ON public.channel_preferences;
DROP POLICY IF EXISTS "Users can delete their own channel preferences" ON public.channel_preferences;

CREATE POLICY "Users can view their own channel preferences" 
  ON public.channel_preferences FOR SELECT 
  USING (user_id = auth.uid());

CREATE POLICY "Users can create their own channel preferences" 
  ON public.channel_preferences FOR INSERT 
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own channel preferences" 
  ON public.channel_preferences FOR UPDATE 
  USING (user_id = auth.uid());

CREATE POLICY "Users can delete their own channel preferences" 
  ON public.channel_preferences FOR DELETE 
  USING (user_id = auth.uid());

-- Historical processing log policies
DROP POLICY IF EXISTS "Users can view their own processing logs" ON public.historical_processing_log;
DROP POLICY IF EXISTS "Users can create their own processing logs" ON public.historical_processing_log;
DROP POLICY IF EXISTS "Users can update their own processing logs" ON public.historical_processing_log;
DROP POLICY IF EXISTS "Users can delete their own processing logs" ON public.historical_processing_log;

CREATE POLICY "Users can view their own processing logs" 
  ON public.historical_processing_log FOR SELECT 
  USING (user_id = auth.uid());

CREATE POLICY "Users can create their own processing logs" 
  ON public.historical_processing_log FOR INSERT 
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own processing logs" 
  ON public.historical_processing_log FOR UPDATE 
  USING (user_id = auth.uid());

CREATE POLICY "Users can delete their own processing logs" 
  ON public.historical_processing_log FOR DELETE 
  USING (user_id = auth.uid());

-- Step 6: Remove customer_id columns (OPTIONAL - Commented out for safety)
-- Uncomment these lines after verifying the migration works correctly

-- ALTER TABLE public.user_prompt_overrides DROP COLUMN IF EXISTS customer_id;
-- ALTER TABLE public.user_banner_settings DROP COLUMN IF EXISTS customer_id;
-- ALTER TABLE public.banner_generation_prompts DROP COLUMN IF EXISTS customer_id;
-- ALTER TABLE public.banner_analytics DROP COLUMN IF EXISTS customer_id;
-- ALTER TABLE public.processing_events DROP COLUMN IF EXISTS customer_id;
-- ALTER TABLE public.channel_preferences DROP COLUMN IF EXISTS customer_id;
-- ALTER TABLE public.historical_processing_log DROP COLUMN IF EXISTS customer_id;

-- Step 7: Create a function to verify migration completion
CREATE OR REPLACE FUNCTION public.verify_user_id_migration()
RETURNS TABLE(table_name text, has_user_id boolean, has_customer_id boolean, user_id_count bigint, customer_id_count bigint)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    'user_prompt_overrides'::text as table_name,
    EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'user_prompt_overrides' AND column_name = 'user_id') as has_user_id,
    EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'user_prompt_overrides' AND column_name = 'customer_id') as has_customer_id,
    (SELECT COUNT(*) FROM user_prompt_overrides WHERE user_id IS NOT NULL) as user_id_count,
    (SELECT COUNT(*) FROM user_prompt_overrides WHERE customer_id IS NOT NULL) as customer_id_count
  UNION ALL
  SELECT 
    'user_banner_settings'::text,
    EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'user_banner_settings' AND column_name = 'user_id'),
    EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'user_banner_settings' AND column_name = 'customer_id'),
    (SELECT COUNT(*) FROM user_banner_settings WHERE user_id IS NOT NULL),
    (SELECT COUNT(*) FROM user_banner_settings WHERE customer_id IS NOT NULL)
  UNION ALL
  SELECT 
    'banner_generation_prompts'::text,
    EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'banner_generation_prompts' AND column_name = 'user_id'),
    EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'banner_generation_prompts' AND column_name = 'customer_id'),
    (SELECT COUNT(*) FROM banner_generation_prompts WHERE user_id IS NOT NULL),
    (SELECT COUNT(*) FROM banner_generation_prompts WHERE customer_id IS NOT NULL)
  UNION ALL
  SELECT 
    'banner_analytics'::text,
    EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'banner_analytics' AND column_name = 'user_id'),
    EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'banner_analytics' AND column_name = 'customer_id'),
    (SELECT COUNT(*) FROM banner_analytics WHERE user_id IS NOT NULL),
    (SELECT COUNT(*) FROM banner_analytics WHERE customer_id IS NOT NULL)
  UNION ALL
  SELECT 
    'processing_events'::text,
    EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'processing_events' AND column_name = 'user_id'),
    EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'processing_events' AND column_name = 'customer_id'),
    (SELECT COUNT(*) FROM processing_events WHERE user_id IS NOT NULL),
    (SELECT COUNT(*) FROM processing_events WHERE customer_id IS NOT NULL)
  UNION ALL
  SELECT 
    'channel_preferences'::text,
    EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'channel_preferences' AND column_name = 'user_id'),
    EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'channel_preferences' AND column_name = 'customer_id'),
    (SELECT COUNT(*) FROM channel_preferences WHERE user_id IS NOT NULL),
    (SELECT COUNT(*) FROM channel_preferences WHERE customer_id IS NOT NULL)
  UNION ALL
  SELECT 
    'historical_processing_log'::text,
    EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'historical_processing_log' AND column_name = 'user_id'),
    EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name = 'historical_processing_log' AND column_name = 'customer_id'),
    (SELECT COUNT(*) FROM historical_processing_log WHERE user_id IS NOT NULL),
    (SELECT COUNT(*) FROM historical_processing_log WHERE customer_id IS NOT NULL);
END;
$$;

-- Step 8: Log migration completion
INSERT INTO public.migration_log (migration_name, executed_at, status, details)
VALUES (
  'final-customer-id-to-user-id-migration',
  NOW(),
  'completed',
  'Successfully migrated all tables from customer_id to user_id. All tables now use user_id for data access and RLS policies.'
); 