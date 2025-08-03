-- SAFE User ID Standardization Migration
-- Run this in Supabase Dashboard SQL Editor
-- This migration is broken into smaller steps to avoid deadlocks

-- STEP 1: Add user_name to article_previews (if not already added)
-- This is a safe operation that doesn't conflict with other operations
ALTER TABLE public.article_previews 
ADD COLUMN IF NOT EXISTS user_name TEXT;

-- STEP 2: Populate user_name from customers table
-- This is a read operation that should be safe
UPDATE public.article_previews 
SET user_name = (
  SELECT c.full_name 
  FROM public.customers c 
  WHERE c.user_id = article_previews.user_id
  LIMIT 1
)
WHERE user_name IS NULL AND user_id IS NOT NULL;

-- STEP 3: Add user_id to articles table (safe operation)
ALTER TABLE public.articles 
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);

-- STEP 4: Populate articles.user_id (safe operation)
UPDATE public.articles 
SET user_id = (
  SELECT c.user_id 
  FROM public.customers c 
  WHERE c.id = articles.customer_id
  LIMIT 1
)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

-- STEP 5: Add user_id to youtube_channels table (safe operation)
ALTER TABLE public.youtube_channels 
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);

-- STEP 6: Populate youtube_channels.user_id (safe operation)
UPDATE public.youtube_channels 
SET user_id = (
  SELECT c.user_id 
  FROM public.customers c 
  WHERE c.id = youtube_channels.customer_id
  LIMIT 1
)
WHERE user_id IS NULL AND customer_id IS NOT NULL;

-- STEP 7: Create indexes for user_id (safe operation)
CREATE INDEX IF NOT EXISTS idx_articles_user_id ON public.articles(user_id);
CREATE INDEX IF NOT EXISTS idx_youtube_channels_user_id ON public.youtube_channels(user_id);
CREATE INDEX IF NOT EXISTS idx_article_previews_user_id ON public.article_previews(user_id);
CREATE INDEX IF NOT EXISTS idx_article_previews_user_name ON public.article_previews(user_name);

-- STEP 8: Update RLS policies for article_previews (safe operation)
DROP POLICY IF EXISTS "Users can view own article previews" ON public.article_previews;
CREATE POLICY "Users can view own article previews" ON public.article_previews 
FOR SELECT USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can insert own article previews" ON public.article_previews;
CREATE POLICY "Users can insert own article previews" ON public.article_previews 
FOR INSERT WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can update own article previews" ON public.article_previews;
CREATE POLICY "Users can update own article previews" ON public.article_previews 
FOR UPDATE USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can delete own article previews" ON public.article_previews;
CREATE POLICY "Users can delete own article previews" ON public.article_previews 
FOR DELETE USING (user_id = auth.uid());

-- STEP 9: Update RLS policies for articles (safe operation)
DROP POLICY IF EXISTS "Users can view own articles" ON public.articles;
CREATE POLICY "Users can view own articles" ON public.articles FOR SELECT USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can insert own articles" ON public.articles;
CREATE POLICY "Users can insert own articles" ON public.articles FOR INSERT WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can update own articles" ON public.articles;
CREATE POLICY "Users can update own articles" ON public.articles FOR UPDATE USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can delete own articles" ON public.articles;
CREATE POLICY "Users can delete own articles" ON public.articles FOR DELETE USING (user_id = auth.uid());

-- STEP 10: Update RLS policies for youtube_channels (safe operation)
DROP POLICY IF EXISTS "Users can view own youtube channels" ON public.youtube_channels;
CREATE POLICY "Users can view own youtube channels" ON public.youtube_channels FOR SELECT USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can insert own youtube channels" ON public.youtube_channels;
CREATE POLICY "Users can insert own youtube channels" ON public.youtube_channels FOR INSERT WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can update own youtube channels" ON public.youtube_channels;
CREATE POLICY "Users can update own youtube channels" ON public.youtube_channels FOR UPDATE USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can delete own youtube channels" ON public.youtube_channels;
CREATE POLICY "Users can delete own youtube channels" ON public.youtube_channels FOR DELETE USING (user_id = auth.uid());

-- STEP 11: Remove customer_id from article_previews (safe operation)
-- This is the most critical step - do this last
ALTER TABLE public.article_previews 
DROP COLUMN IF EXISTS customer_id;

-- STEP 12: Remove customer_id from articles (safe operation)
ALTER TABLE public.articles 
DROP COLUMN IF EXISTS customer_id;

-- STEP 13: Remove customer_id from youtube_channels (safe operation)
ALTER TABLE public.youtube_channels 
DROP COLUMN IF EXISTS customer_id;

-- STEP 14: Drop old customer_id indexes (safe operation)
DROP INDEX IF EXISTS idx_article_previews_customer_id;
DROP INDEX IF EXISTS idx_articles_customer_id;
DROP INDEX IF EXISTS idx_youtube_channels_customer_id;

-- STEP 15: Update function to use user_id (safe operation)
CREATE OR REPLACE FUNCTION public.increment_preview_usage(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Update customer usage tracking
  UPDATE public.customers 
  SET articles_used_this_month = articles_used_this_month + 1
  WHERE user_id = p_user_id;
  
  -- Update billing plan usage if exists
  UPDATE public.billing_plans 
  SET articles_used_this_month = articles_used_this_month + 1
  WHERE user_id = p_user_id;
END;
$$;

-- Success message
SELECT 'User ID standardization migration completed successfully!' as status; 