-- Standardize all tables to use user_id only
-- This migration removes the duplication between user_id and customer_id

-- Step 1: Add user_id to articles table if it doesn't exist
ALTER TABLE public.articles 
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

-- Step 2: Populate user_id in articles from customers table
UPDATE public.articles 
SET user_id = (
  SELECT c.user_id 
  FROM public.customers c 
  WHERE c.id = articles.customer_id
)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

-- Step 3: Make user_id NOT NULL in articles
ALTER TABLE public.articles 
ALTER COLUMN user_id SET NOT NULL;

-- Step 4: Add user_id to youtube_channels if it doesn't exist
ALTER TABLE public.youtube_channels 
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

-- Step 5: Populate user_id in youtube_channels from customers table
UPDATE public.youtube_channels 
SET user_id = (
  SELECT c.user_id 
  FROM public.customers c 
  WHERE c.id = youtube_channels.customer_id
)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

-- Step 6: Make user_id NOT NULL in youtube_channels
ALTER TABLE public.youtube_channels 
ALTER COLUMN user_id SET NOT NULL;

-- Step 7: Add user_id to article_previews if it doesn't exist
ALTER TABLE public.article_previews 
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

-- Step 8: Populate user_id in article_previews from customers table
UPDATE public.article_previews 
SET user_id = (
  SELECT c.user_id 
  FROM public.customers c 
  WHERE c.id = article_previews.customer_id
)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

-- Step 9: Make user_id NOT NULL in article_previews
ALTER TABLE public.article_previews 
ALTER COLUMN user_id SET NOT NULL;

-- Step 10: Update RLS policies to use user_id directly
-- Articles table policies
DROP POLICY IF EXISTS "Users can view their own articles" ON public.articles;
DROP POLICY IF EXISTS "Users can create their own articles" ON public.articles;
DROP POLICY IF EXISTS "Users can update their own articles" ON public.articles;
DROP POLICY IF EXISTS "Users can delete their own articles" ON public.articles;

CREATE POLICY "Users can view their own articles" 
  ON public.articles FOR SELECT 
  USING (user_id = auth.uid());

CREATE POLICY "Users can create their own articles" 
  ON public.articles FOR INSERT 
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own articles" 
  ON public.articles FOR UPDATE 
  USING (user_id = auth.uid());

CREATE POLICY "Users can delete their own articles" 
  ON public.articles FOR DELETE 
  USING (user_id = auth.uid());

-- Article previews table policies
DROP POLICY IF EXISTS "Users can view their own article previews" ON public.article_previews;
DROP POLICY IF EXISTS "Users can create their own article previews" ON public.article_previews;
DROP POLICY IF EXISTS "Users can update their own article previews" ON public.article_previews;
DROP POLICY IF EXISTS "Users can delete their own article previews" ON public.article_previews;

CREATE POLICY "Users can view their own article previews" 
  ON public.article_previews FOR SELECT 
  USING (user_id = auth.uid());

CREATE POLICY "Users can create their own article previews" 
  ON public.article_previews FOR INSERT 
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own article previews" 
  ON public.article_previews FOR UPDATE 
  USING (user_id = auth.uid());

CREATE POLICY "Users can delete their own article previews" 
  ON public.article_previews FOR DELETE 
  USING (user_id = auth.uid());

-- YouTube channels table policies
DROP POLICY IF EXISTS "Users can view their own youtube channels" ON public.youtube_channels;
DROP POLICY IF EXISTS "Users can create their own youtube channels" ON public.youtube_channels;
DROP POLICY IF EXISTS "Users can update their own youtube channels" ON public.youtube_channels;
DROP POLICY IF EXISTS "Users can delete their own youtube channels" ON public.youtube_channels;

CREATE POLICY "Users can view their own youtube channels" 
  ON public.youtube_channels FOR SELECT 
  USING (user_id = auth.uid());

CREATE POLICY "Users can create their own youtube channels" 
  ON public.youtube_channels FOR INSERT 
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own youtube channels" 
  ON public.youtube_channels FOR UPDATE 
  USING (user_id = auth.uid());

CREATE POLICY "Users can delete their own youtube channels" 
  ON public.youtube_channels FOR DELETE 
  USING (user_id = auth.uid());

-- Step 11: Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_articles_user_id ON public.articles(user_id);
CREATE INDEX IF NOT EXISTS idx_article_previews_user_id ON public.article_previews(user_id);
CREATE INDEX IF NOT EXISTS idx_youtube_channels_user_id ON public.youtube_channels(user_id);

-- Step 12: Update functions to use user_id instead of customer_id
-- Update the get_user_effective_limits function
CREATE OR REPLACE FUNCTION public.get_user_effective_limits(p_user_id uuid)
RETURNS TABLE(
  articles_limit integer,
  channels_limit integer,
  current_period_start timestamp with time zone,
  current_period_end timestamp with time zone,
  articles_used_this_month integer,
  channels_used integer,
  usage_percentage numeric,
  days_remaining_in_period integer,
  estimated_monthly_usage integer,
  on_track_for_limit boolean,
  plan text
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  customer_record RECORD;
  plan_record RECORD;
  current_date timestamp with time zone := now();
  period_start timestamp with time zone;
  period_end timestamp with time zone;
BEGIN
  -- Get customer data
  SELECT * INTO customer_record
  FROM customers
  WHERE user_id = p_user_id
  LIMIT 1;

  IF NOT FOUND THEN
    -- Return default limits for new users
    RETURN QUERY SELECT
      10 as articles_limit,
      3 as channels_limit,
      date_trunc('month', current_date) as current_period_start,
      (date_trunc('month', current_date) + interval '1 month - 1 day') as current_period_end,
      0 as articles_used_this_month,
      0 as channels_used,
      0.0 as usage_percentage,
      30 as days_remaining_in_period,
      0 as estimated_monthly_usage,
      true as on_track_for_limit,
      'free' as plan;
    RETURN;
  END IF;

  -- Get plan data
  SELECT * INTO plan_record
  FROM billing_plans
  WHERE id = customer_record.plan_id
  LIMIT 1;

  -- Calculate period dates
  period_start := date_trunc('month', current_date);
  period_end := (period_start + interval '1 month - 1 day');

  -- Return calculated limits
  RETURN QUERY SELECT
    COALESCE(plan_record.max_articles_per_month, 10) as articles_limit,
    COALESCE(plan_record.max_channels, 3) as channels_limit,
    period_start as current_period_start,
    period_end as current_period_end,
    (SELECT COUNT(*) FROM articles WHERE user_id = p_user_id AND created_at >= period_start) as articles_used_this_month,
    (SELECT COUNT(*) FROM youtube_channels WHERE user_id = p_user_id) as channels_used,
    CASE 
      WHEN COALESCE(plan_record.max_articles_per_month, 10) > 0 
      THEN (SELECT COUNT(*) FROM articles WHERE user_id = p_user_id AND created_at >= period_start)::numeric / COALESCE(plan_record.max_articles_per_month, 10)::numeric * 100
      ELSE 0 
    END as usage_percentage,
    EXTRACT(day FROM (period_end - current_date))::integer as days_remaining_in_period,
    (SELECT COUNT(*) FROM articles WHERE user_id = p_user_id AND created_at >= period_start) as estimated_monthly_usage,
    (SELECT COUNT(*) FROM articles WHERE user_id = p_user_id AND created_at >= period_start) <= COALESCE(plan_record.max_articles_per_month, 10) as on_track_for_limit,
    COALESCE(plan_record.name, 'free') as plan;
END;
$$;

-- Step 13: Add comments to document the standardization
COMMENT ON COLUMN public.articles.user_id IS 'Standardized user reference - use this instead of customer_id';
COMMENT ON COLUMN public.article_previews.user_id IS 'Standardized user reference - use this instead of customer_id';
COMMENT ON COLUMN public.youtube_channels.user_id IS 'Standardized user reference - use this instead of customer_id';

-- Step 14: Create a view for backward compatibility (optional)
CREATE OR REPLACE VIEW public.articles_with_user_info AS
SELECT 
  a.*,
  c.email as user_email,
  c.full_name as user_name
FROM public.articles a
LEFT JOIN public.customers c ON a.user_id = c.user_id;

-- Step 15: Update any existing triggers or functions that reference customer_id
-- This will be done in separate migrations if needed

-- Step 16: Add a note about the migration
DO $$
BEGIN
  RAISE NOTICE 'Migration completed: All tables now use user_id as the primary user reference';
  RAISE NOTICE 'customer_id columns are kept for backward compatibility but should not be used in new code';
END $$; 

-- Standardize article_previews table to use user_id only
-- Remove customer_id and add user_name for better user identification

-- Step 1: Add user_name column to article_previews
ALTER TABLE public.article_previews 
ADD COLUMN IF NOT EXISTS user_name TEXT;

-- Step 2: Populate user_name from customers table based on user_id
UPDATE public.article_previews 
SET user_name = (
  SELECT c.full_name 
  FROM public.customers c 
  WHERE c.user_id = article_previews.user_id
  LIMIT 1
)
WHERE user_name IS NULL AND user_id IS NOT NULL;

-- Step 3: Update RLS policies to use user_id only
DROP POLICY IF EXISTS "Users can view their own article previews" ON article_previews;
DROP POLICY IF EXISTS "Users can create their own article previews" ON article_previews;
DROP POLICY IF EXISTS "Users can update their own article previews" ON article_previews;
DROP POLICY IF EXISTS "Users can delete their own article previews" ON article_previews;

-- Create new policies using user_id only
CREATE POLICY "Users can view their own article previews" 
  ON article_previews 
  FOR SELECT 
  USING (user_id = auth.uid());

CREATE POLICY "Users can create their own article previews" 
  ON article_previews 
  FOR INSERT 
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own article previews" 
  ON article_previews 
  FOR UPDATE 
  USING (user_id = auth.uid());

CREATE POLICY "Users can delete their own article previews" 
  ON article_previews 
  FOR DELETE 
  USING (user_id = auth.uid());

-- Step 4: Remove customer_id column from article_previews
ALTER TABLE public.article_previews 
DROP COLUMN IF EXISTS customer_id;

-- Step 5: Update indexes to use user_id
DROP INDEX IF EXISTS idx_article_previews_customer_id;
CREATE INDEX IF NOT EXISTS idx_article_previews_user_id ON public.article_previews(user_id);
CREATE INDEX IF NOT EXISTS idx_article_previews_user_name ON public.article_previews(user_name);

-- Step 6: Update any functions that reference customer_id in article_previews
-- This will be handled by the application code updates

-- Step 7: Add comment for documentation
COMMENT ON COLUMN article_previews.user_name IS 'User display name for easier identification';
COMMENT ON COLUMN article_previews.user_id IS 'Direct reference to auth.users(id) - standardized user identification'; 